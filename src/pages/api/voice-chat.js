// src/pages/api/voice-chat.js
// The voice agent's brain. The browser sends the running conversation (after Fish
// speech-to-text) and gets back one assistant message: spoken text, or tool calls
// the browser then runs through /api/sync-voice before asking again.
import OpenAI from "openai";
import { ref, get } from "firebase/database";
import { db } from "../../lib/firebase";
import { getMasterRuleBook, POLICY_VERSION } from "../../lib/ruleBook";
import { withApiLogger } from "../../lib/apiMiddleware";
import { resolveTenantId } from "../../lib/tenantResolver";
import { recordAuthoritativeAiTrace } from "../../lib/aiTracer";
import { VOICE_TOOLS } from "../../lib/voiceTools";
import {
  validateRequestBodySize,
  acquireConcurrencySlot,
  checkAndReserveBudget,
} from "../../lib/publicEndpointGuard";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "32kb",
    },
  },
};

// Chat Completions model for the voice agent. aiVoiceModel used to name a realtime
// model and is deliberately not read here; aiModel is the shared text model setting.
const DEFAULT_VOICE_LLM = "gpt-4o-mini";
const MAX_HISTORY_MESSAGES = 40;
const MAX_CONTENT_CHARS = 2000;

const isValidSessionId = (id) => /^lead_\d+_[a-z0-9]{5,10}$/i.test(id);

function generateHash(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) hash = (hash * 33) ^ str.charCodeAt(i);
  return (hash >>> 0).toString(16);
}

const KNOWN_TOOLS = new Set(VOICE_TOOLS.map((t) => t.function.name));

// The browser supplies the conversation, so every message is rebuilt from known
// fields. The system prompt is always built here, never taken from the client.
function sanitizeMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) return null;
  const clean = [];
  for (const m of rawMessages.slice(-MAX_HISTORY_MESSAGES)) {
    if (!m || typeof m !== "object") return null;
    if (m.role === "user") {
      if (typeof m.content !== "string") return null;
      clean.push({ role: "user", content: m.content.slice(0, MAX_CONTENT_CHARS) });
    } else if (m.role === "assistant") {
      const msg = { role: "assistant", content: typeof m.content === "string" ? m.content.slice(0, MAX_CONTENT_CHARS) : null };
      if (Array.isArray(m.tool_calls)) {
        const calls = m.tool_calls
          .filter((c) => c && typeof c.id === "string" && KNOWN_TOOLS.has(c.function?.name))
          .map((c) => ({
            id: c.id.slice(0, 64),
            type: "function",
            function: { name: c.function.name, arguments: String(c.function.arguments || "{}").slice(0, 4000) },
          }));
        if (calls.length) msg.tool_calls = calls;
      }
      clean.push(msg);
    } else if (m.role === "tool") {
      if (typeof m.tool_call_id !== "string") return null;
      clean.push({ role: "tool", tool_call_id: m.tool_call_id.slice(0, 64), content: String(m.content ?? "").slice(0, 4000) });
    } else {
      return null;
    }
  }
  // A tool result with no preceding assistant tool call is rejected by OpenAI, and
  // trimming history can orphan one, so drop leading tool messages.
  while (clean.length && clean[0].role === "tool") clean.shift();
  return clean;
}

async function handler(req, res, apiLogger) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED" });
  }
  if (!validateRequestBodySize(req, res, 32768)) return;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "Voice agent is not configured." });

  const { session_id, messages: rawMessages, retrievedKnowledge = "" } = req.body || {};
  if (!session_id || !isValidSessionId(session_id)) {
    return res.status(400).json({ error: "A valid session_id is required.", code: "INVALID_SESSION" });
  }
  const messages = sanitizeMessages(rawMessages);
  if (!messages || messages.length === 0) {
    return res.status(400).json({ error: "messages must be a non-empty valid array.", code: "INVALID_PAYLOAD" });
  }

  const tenantId = resolveTenantId(req);
  const isTenant = tenantId && tenantId !== "default";

  const concurrency = acquireConcurrencySlot(tenantId, 8);
  if (!concurrency.allowed) {
    return res.status(429).json({ error: concurrency.error, code: "CONCURRENCY_LIMIT_EXCEEDED", tenantId });
  }
  const budget = checkAndReserveBudget(tenantId, 500);
  if (!budget.allowed) {
    concurrency.release();
    return res.status(429).json({ error: budget.error, code: budget.code, tenantId });
  }

  const release = (tokens) => {
    budget.commit(tokens);
    concurrency.release();
  };

  try {
    if (isTenant) {
      const tenantSnap = await get(ref(db, `tenants/${tenantId}`));
      if (!tenantSnap.exists()) {
        release(0);
        apiLogger.warn("security", "unauthorized_fake_tenant_voice_access", { context: { tenantId } });
        return res.status(404).json({ error: `Tenant '${tenantId}' not found or unauthorized.` });
      }
    }

    let serverContext = {};
    let privacyPatch = [];
    let factualSummary = "No prior conversation.";
    const prospectPath = isTenant ? `tenants/${tenantId}/prospects/${session_id}` : `prospects/${session_id}`;
    try {
      let prospectSnap = await get(ref(db, prospectPath));
      if (!prospectSnap.exists() && isTenant) prospectSnap = await get(ref(db, `prospects/${session_id}`));
      if (prospectSnap.exists()) {
        const data = prospectSnap.val();
        serverContext = data.context_patch || {};
        privacyPatch = data.privacy_patch || [];
        if (data.factual_summary) factualSummary = data.factual_summary;
      }
    } catch (dbErr) {
      apiLogger.error("Firebase read error during voice turn:", dbErr);
    }

    const { instructions, botConfig } = await getMasterRuleBook("voice", serverContext, String(retrievedKnowledge).slice(0, 8000), tenantId);

    if (botConfig.voiceEnabled === false) {
      release(0);
      return res.status(403).json({ error: "Voice features have been disabled by the administrator. Please use the text chat." });
    }

    const systemPrompt = `${instructions}

EXISTING SESSION CONTEXT:
Factual Summary: ${factualSummary}
Explicitly Refused Fields: ${privacyPatch.length > 0 ? privacyPatch.join(", ") : "None"}

TOOL CALLING PROTOCOL (CRITICAL):
1. IMMEDIATE EXECUTION: If a user asks for a human, callback, or audit, IMMEDIATELY call the appropriate tool.
2. PRIVACY REFUSALS: If a user declines to provide detail, log it with 'record_privacy_preference'.
3. DATA DELETION: If a user asks to delete their data, erase history, or forget them, IMMEDIATELY invoke the 'request_data_deletion' tool.

SPOKEN REPLY PROTOCOL (CRITICAL):
- Your reply is converted to speech. Write plain spoken sentences only: no markdown, lists, emoji, brackets, or the "|" character.
- Keep each turn to one or two short sentences, then stop and let the visitor speak. Ask one question at a time.
- Do not restate what the visitor just said before answering.
- When you must call a tool, say a short natural filler first (for example "Sure, one sec") in the same turn.
- The visitor's words come from automatic speech recognition and may contain errors. Confirm emails, phone numbers and website addresses by reading them back before saving them.`;

    const model = botConfig.aiModel || DEFAULT_VOICE_LLM;
    const sessionVersions = {
      policy: POLICY_VERSION,
      config_snapshot: generateHash(JSON.stringify(botConfig)),
      knowledge: retrievedKnowledge ? generateHash(String(retrievedKnowledge)) : "none",
      model,
    };

    const startTime = Date.now();
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      tools: VOICE_TOOLS,
      temperature: parseFloat(botConfig.temperature ?? 0.4),
      max_tokens: 220,
    });

    const choice = completion.choices?.[0]?.message || {};
    const usage = completion.usage || {};
    release(usage.total_tokens || 500);

    recordAuthoritativeAiTrace({
      provider: "openai",
      model,
      tenantId,
      sessionId: session_id,
      operation: "voice_chat",
      usage: {
        total_tokens: usage.total_tokens ?? "unknown",
        prompt_tokens: usage.prompt_tokens ?? "unknown",
        completion_tokens: usage.completion_tokens ?? "unknown",
      },
      status: "completed",
      estimatedCostUsd: "unknown",
      duration_ms: Date.now() - startTime,
    });

    return res.status(200).json({
      message: {
        role: "assistant",
        content: choice.content || null,
        ...(choice.tool_calls?.length ? { tool_calls: choice.tool_calls } : {}),
      },
      versions: sessionVersions,
    });
  } catch (error) {
    release(0);
    apiLogger.error("Voice chat turn failed:", error);
    return res.status(502).json({ error: "The voice agent could not respond." });
  }
}

export default withApiLogger(handler, "Voice-Chat-API");
