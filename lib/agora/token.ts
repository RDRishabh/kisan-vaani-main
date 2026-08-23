// RTC token minting. Server-only — the App Certificate never leaves this process.

import { RtcRole, RtcTokenBuilder } from "agora-token";
import {
  TOKEN_TTL_SECONDS,
  agoraAppCertificate,
  agoraAppId,
} from "@/lib/agora/config";

export type MintedToken = {
  token: string;
  appId: string;
  channel: string;
  uid: number;
  /** Unix seconds at which the token stops working. */
  expiresAt: number;
};

/**
 * Mint a publisher token for one participant in one channel.
 * Throws when Agora is unconfigured; callers turn that into a 503 rather than
 * leaking configuration state to the browser.
 */
export function mintRtcToken(params: {
  channel: string;
  uid: number;
  ttlSeconds?: number;
}): MintedToken {
  const appId = agoraAppId();
  const appCertificate = agoraAppCertificate();
  if (!appId || !appCertificate) {
    throw new Error("agora rtc not configured");
  }

  const ttl = Math.min(Math.max(params.ttlSeconds ?? TOKEN_TTL_SECONDS, 60), 86_400);
  const expire = Math.floor(Date.now() / 1000) + ttl;

  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    params.channel,
    params.uid,
    RtcRole.PUBLISHER,
    expire,
    expire,
  );

  return { token, appId, channel: params.channel, uid: params.uid, expiresAt: expire };
}

/** Random non-zero uid for a browser participant. */
export function newListenerUid(): number {
  return Math.floor(Math.random() * 1_000_000) + 10_000;
}
