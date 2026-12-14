// src/pages/api/tts.js
// Text to speech through Fish Audio. Used for the voice agent's spoken replies and
// for read-aloud in text chat.
import { Readable } from "stream";
import { withApiLogger } from "../../lib/apiMiddleware";
import { resolveTenantId } from "../../lib/tenantResolver";
import { recordAuthoritativeAiTrace } from "../../lib/aiTracer";
import { fishSynthesize, resolveFishVoice } from "../../lib/fishAudio";
import {
  validateRequestBodySize,
  acquireConcurrencySlot,
  checkAndReserveBudget,
} from "../../lib/publicEndpointGuard";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "16kb",
    },
  },
};

// Spoken replies are short; a hard cap keeps one request from running up the bill.
const MAX_TTS_CHARS = 1000;

// Fish reads bracket cues like [happy] as delivery instructions. Visitors and model
// output are not trusted to inject them mid-sentence, and markdown or pipe chunking
// from the text chat sounds wrong when spoken, so both are stripped.
function cleanForSpeech(text) {
  return String(text)
    .replace(/\|/g, " ")
    .replace(/[*_`#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function handler(req, res, apiLogger) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed", code: "METHOD_NOT_ALLOWED" });
  }

  // 1. Enforce 16KB body size cap (returns 413)
  if (!validateRequestBodySize(req, res, 16384)) return;

  const { text, voiceId } = req.body || {};

  // 2. Validate payload fields (returns 400)
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ error: "text required as a non-empty string", code: "INVALID_PAYLOAD" });
  }
  if (text.length > MAX_TTS_CHARS) {
    return res.status(400).json({ error: `text exceeds maximum length of ${MAX_TTS_CHARS} characters`, code: "INVALID_PAYLOAD" });
  }

  const spoken = cleanForSpeech(text);
  if (!spoken) {
    return res.status(400).json({ error: "text has nothing to speak", code: "INVALID_PAYLOAD" });
  }

  const tenantId = resolveTenantId(req) || "default";

  // 3. Concurrency check (returns 429)
  const concurrency = acquireConcurrencySlot(tenantId, 8);
  if (!concurrency.allowed) {
    return res.status(429).json({ error: concurrency.error, code: "CONCURRENCY_LIMIT_EXCEEDED", tenantId });
  }

  // 4. Budget check & reservation (returns 429)
  const budget = checkAndReserveBudget(tenantId, 200);
  if (!budget.allowed) {
    concurrency.release();
    return res.status(429).json({ error: budget.error, code: budget.code, tenantId });
  }

  const startTime = Date.now();
  const referenceId = resolveFishVoice(voiceId);

  try {
    const upstream = await fishSynthesize(spoken, { referenceId, format: "mp3" });
    const duration_ms = Date.now() - startTime;

    budget.commit(200);
    concurrency.release();

    // TTS returns a byte stream without a token count, so tokens are recorded as "unknown" (never 0).
    recordAuthoritativeAiTrace({
      provider: "fish-audio",
      model: referenceId,
      tenantId,
      sessionId: req.body?.session_id || "tts_preview",
      operation: "tts",
      usage: {
        total_tokens: "unknown",
        prompt_tokens: "unknown",
        completion_tokens: "unknown",
        characters: spoken.length,
      },
      status: "completed",
      estimatedCostUsd: "unknown",
      duration_ms,
    });

    res.setHeader("Server-Timing", `fish;dur=${duration_ms}`);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    budget.commit(0);
    concurrency.release();
    apiLogger.error("Fish Audio TTS Error:", error);
    res.status(502).json({ error: "Text-to-Speech failed" });
  }
}

export default withApiLogger(handler, "tts-API");
