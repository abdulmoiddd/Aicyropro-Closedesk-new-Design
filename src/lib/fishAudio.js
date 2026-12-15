// src/lib/fishAudio.js
// Server-only client for Fish Audio speech-to-text (/v1/asr) and text-to-speech (/v1/tts).
// The API key is read from the environment and must never be sent to the browser.

import {
  DEFAULT_FISH_REFERENCE_ID,
  FISH_REFERENCE_ID_PATTERN,
  isFishReferenceId,
} from "./fishVoices";

export { DEFAULT_FISH_REFERENCE_ID };

const FISH_BASE_URL = "https://api.fish.audio";

// Default voice and model. Both can be overridden per deployment through env vars.
const DEFAULT_FISH_TTS_MODEL = "s3-pro-free";

function getFishKey() {
  // .env.local stores this as "Fish_API_KEY"; accept the upper-case spelling too.
  const key = process.env.Fish_API_KEY || process.env.FISH_API_KEY;
  if (!key) throw new Error("Fish_API_KEY is not configured");
  return key;
}

/**
 * Chatbot Settings stores a Fish reference id (see lib/fishVoices), and that is
 * what is used. Configs saved before the move to Fish hold Polly or OpenAI voice
 * names instead; those are not reference ids, so they fall back to FISH_REFERENCE_ID
 * if the deployment sets one and to the default voice otherwise. An unknown id is
 * never sent upstream.
 */
export function resolveFishVoice(voiceId) {
  const candidate = String(voiceId || "").trim();
  if (isFishReferenceId(candidate)) return candidate;
  const fromEnv = String(process.env.FISH_REFERENCE_ID || "").trim();
  return FISH_REFERENCE_ID_PATTERN.test(fromEnv) ? fromEnv : DEFAULT_FISH_REFERENCE_ID;
}

async function readError(response) {
  const body = await response.text().catch(() => "");
  const error = new Error(`Fish Audio ${response.status}: ${body.slice(0, 300)}`);
  error.status = response.status;
  return error;
}

/**
 * Speech to text. `audio` is a Buffer holding a complete audio file (wav, mp3, ...).
 * Returns the transcript string (empty when nothing intelligible was said).
 */
export async function fishTranscribe(audio, { filename = "speech.wav", mimeType = "audio/wav", signal } = {}) {
  const formData = new FormData();
  formData.append("audio", new Blob([audio], { type: mimeType }), filename);

  const response = await fetch(`${FISH_BASE_URL}/v1/asr`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getFishKey()}` },
    body: formData,
    signal,
  });
  if (!response.ok) throw await readError(response);

  const { text } = await response.json();
  return typeof text === "string" ? text.trim() : "";
}

/**
 * Text to speech. Returns the raw fetch Response so callers can stream the body.
 */
export async function fishSynthesize(text, { referenceId, format = "mp3", signal } = {}) {
  const response = await fetch(`${FISH_BASE_URL}/v1/tts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getFishKey()}`,
      "Content-Type": "application/json",
      model: process.env.FISH_TTS_MODEL || DEFAULT_FISH_TTS_MODEL,
    },
    body: JSON.stringify({
      text,
      reference_id: resolveFishVoice(referenceId),
      format,
    }),
    signal,
  });
  if (!response.ok) throw await readError(response);
  return response;
}
