// src/pages/api/voice-stt.js
// Speech to text for the voice agent. The browser records one utterance, encodes it
// as WAV and POSTs the raw bytes here; the audio is forwarded to Fish Audio /v1/asr.
import { withApiLogger } from "../../lib/apiMiddleware";
import { resolveTenantId } from "../../lib/tenantResolver";
import { recordAuthoritativeAiTrace } from "../../lib/aiTracer";
import { fishTranscribe } from "../../lib/fishAudio";
import {
  validateRequestBodySize,
  acquireConcurrencySlot,
  checkAndReserveBudget,
} from "../../lib/publicEndpointGuard";

// 16 kHz mono 16-bit WAV is ~32 KB per second, so 2 MB covers more than a minute.
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const MIN_AUDIO_BYTES = 1024;

export const config = {
  api: {
    bodyParser: false,
  },
};

const isValidSessionId = (id) => /^lead_\d+_[a-z0-9]{5,10}$/i.test(id);

async function readBody(req, maxBytes) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const error = new Error("Audio too large");
      error.code = "PAYLOAD_TOO_LARGE";
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function handler(req, res, apiLogger) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED" });
  }
  if (!validateRequestBodySize(req, res, MAX_AUDIO_BYTES)) return;

  const sessionId = String(req.headers["x-voice-session"] || "");
  if (!isValidSessionId(sessionId)) {
    return res.status(400).json({ error: "A valid session id is required.", code: "INVALID_SESSION" });
  }

  const tenantId = resolveTenantId(req) || "default";

  const concurrency = acquireConcurrencySlot(tenantId, 8);
  if (!concurrency.allowed) {
    return res.status(429).json({ error: concurrency.error, code: "CONCURRENCY_LIMIT_EXCEEDED", tenantId });
  }
  const budget = checkAndReserveBudget(tenantId, 100);
  if (!budget.allowed) {
    concurrency.release();
    return res.status(429).json({ error: budget.error, code: budget.code, tenantId });
  }

  const startTime = Date.now();
  try {
    const audio = await readBody(req, MAX_AUDIO_BYTES);
    if (audio.length < MIN_AUDIO_BYTES) {
      budget.commit(0);
      concurrency.release();
      return res.status(200).json({ text: "" });
    }

    const text = await fishTranscribe(audio, { filename: "speech.wav", mimeType: "audio/wav" });
    const duration_ms = Date.now() - startTime;

    budget.commit(100);
    concurrency.release();

    recordAuthoritativeAiTrace({
      provider: "fish-audio",
      model: "asr",
      tenantId,
      sessionId,
      operation: "stt",
      usage: { total_tokens: "unknown", prompt_tokens: "unknown", completion_tokens: "unknown", audio_bytes: audio.length },
      status: "completed",
      estimatedCostUsd: "unknown",
      duration_ms,
    });

    return res.status(200).json({ text, duration_ms });
  } catch (error) {
    budget.commit(0);
    concurrency.release();
    if (error.code === "PAYLOAD_TOO_LARGE") {
      return res.status(413).json({ error: "Audio too large", code: "PAYLOAD_TOO_LARGE" });
    }
    apiLogger.error("Fish Audio STT Error:", error);
    return res.status(502).json({ error: "Speech recognition failed" });
  }
}

export default withApiLogger(handler, "Voice-STT-API");
