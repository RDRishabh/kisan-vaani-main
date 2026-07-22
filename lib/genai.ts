import type { GoogleGenAI } from "@google/genai";

// Resilient Gemini call: brief retry + fallback model when the primary is
// throttled (429), overloaded (503), or unavailable to the API key (404).
type GenParams = Omit<Parameters<GoogleGenAI["models"]["generateContent"]>[0], "model">;

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function isTransientOverload(err: unknown): boolean {
  const msg = errorMessage(err);
  return /503|UNAVAILABLE|high demand|overloaded|SERVICE_UNAVAILABLE|MODEL_CAPACITY_EXHAUSTED/i.test(
    msg,
  );
}

function shouldRetryOnFallback(err: unknown, primary: string, fallback: string): boolean {
  if (fallback === primary) return false;
  const msg = errorMessage(err);
  return (
    /429|RESOURCE_EXHAUSTED|quota/i.test(msg) ||
    isTransientOverload(err) ||
    /404|NOT_FOUND|no longer available/i.test(msg)
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateContentResilient(ai: GoogleGenAI, params: GenParams) {
  const primary = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const fallback = process.env.GEMINI_MODEL_FALLBACK || "gemini-3.1-flash-lite";

  try {
    return await ai.models.generateContent({ model: primary, ...params });
  } catch (err) {
    if (isTransientOverload(err)) {
      console.error(`gemini ${primary} overloaded (503) — retrying once after 2s`);
      await sleep(2000);
      try {
        return await ai.models.generateContent({ model: primary, ...params });
      } catch (retryErr) {
        if (!shouldRetryOnFallback(retryErr, primary, fallback)) throw retryErr;
        console.error(`gemini ${primary} still overloaded — retrying on ${fallback}`);
        return await ai.models.generateContent({ model: fallback, ...params });
      }
    }
    if (!shouldRetryOnFallback(err, primary, fallback)) throw err;
    console.error(`gemini ${primary} unavailable — retrying on ${fallback}`);
    return await ai.models.generateContent({ model: fallback, ...params });
  }
}
