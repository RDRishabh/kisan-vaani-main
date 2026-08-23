"use client";

// Browser-side Agora RTC helper.
//
// The SDK is imported dynamically so it never enters the server bundle and never
// costs anything on page load — /demo only pays for it if a farmer actually
// starts a voice session.
//
// The browser holds no Agora secret: it gets appId, channel, uid and a
// short-lived token from /api/agora/session and nothing more.

import type {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  IMicrophoneAudioTrack,
} from "agora-rtc-sdk-ng";

export type VoiceSessionCredentials = {
  appId: string;
  channel: string;
  uid: number;
  token: string;
};

export type VoiceConnectionHandlers = {
  /** Agent audio started arriving — the farmer can now hear KisanVaani. */
  onAgentAudio?: () => void;
  /** Agent stopped publishing (finished speaking or left). */
  onAgentGone?: () => void;
  /** Volume 0..100 for the farmer's own mic, for the level meter. */
  onMicLevel?: (level: number) => void;
  /** Agent volume 0..100 — drives the "Speaking" state. */
  onAgentLevel?: (level: number) => void;
  /** Connection dropped or failed — the UI shows a recoverable error. */
  onDisconnected?: (reason: string) => void;
};

export type VoiceConnection = {
  setMuted: (muted: boolean) => Promise<void>;
  leave: () => Promise<void>;
};

/** Thrown when the browser cannot give us a microphone. */
export class MicrophoneError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MicrophoneError";
  }
}

/**
 * Join the channel and publish the farmer's microphone.
 * Rejects with MicrophoneError when permission is denied or no device exists, so
 * the caller can show the right message instead of a generic failure.
 */
export async function joinVoiceChannel(
  creds: VoiceSessionCredentials,
  handlers: VoiceConnectionHandlers = {},
): Promise<VoiceConnection> {
  const AgoraRTC = (await import("agora-rtc-sdk-ng")).default;
  AgoraRTC.setLogLevel(3); // warnings and errors only

  const client: IAgoraRTCClient = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });

  client.on("user-published", async (user: IAgoraRTCRemoteUser, mediaType) => {
    if (mediaType !== "audio") return;
    try {
      await client.subscribe(user, "audio");
      user.audioTrack?.play();
      handlers.onAgentAudio?.();
    } catch (err) {
      console.error("agora subscribe failed:", err instanceof Error ? err.message : err);
    }
  });

  client.on("user-unpublished", (_user, mediaType) => {
    if (mediaType === "audio") handlers.onAgentGone?.();
  });

  client.on("user-left", () => handlers.onAgentGone?.());

  client.on("connection-state-change", (state) => {
    if (state === "DISCONNECTED" || state === "RECONNECTING") {
      handlers.onDisconnected?.(state);
    }
  });

  // Volume indication drives the Listening / Speaking status lights.
  if (handlers.onMicLevel || handlers.onAgentLevel) {
    client.enableAudioVolumeIndicator();
    client.on("volume-indicator", (volumes) => {
      for (const v of volumes) {
        const level = Math.round(v.level);
        if (String(v.uid) === String(creds.uid)) handlers.onMicLevel?.(level);
        else handlers.onAgentLevel?.(level);
      }
    });
  }

  await client.join(creds.appId, creds.channel, creds.token, creds.uid);

  let micTrack: IMicrophoneAudioTrack;
  try {
    micTrack = await AgoraRTC.createMicrophoneAudioTrack({
      AEC: true, // echo cancellation
      ANS: true, // automatic noise suppression
      AGC: true, // automatic gain control
      encoderConfig: "speech_standard",
    });
  } catch (err) {
    await client.leave().catch(() => {});
    const message = err instanceof Error ? err.message : String(err);
    throw new MicrophoneError(message);
  }

  try {
    await client.publish([micTrack]);
  } catch (err) {
    micTrack.close();
    await client.leave().catch(() => {});
    throw err;
  }

  let closed = false;

  return {
    async setMuted(muted: boolean) {
      if (closed) return;
      await micTrack.setEnabled(!muted);
    },
    async leave() {
      if (closed) return;
      closed = true;
      try {
        await client.unpublish([micTrack]).catch(() => {});
        micTrack.stop();
        micTrack.close();
      } finally {
        client.removeAllListeners();
        await client.leave().catch(() => {});
      }
    },
  };
}
