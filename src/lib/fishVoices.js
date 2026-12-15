// src/lib/fishVoices.js
// The voices the desk can speak with, as Fish Audio reference ids. Safe to import
// in the browser: ids and labels only, never the API key. Chatbot Settings picks
// from this list, /api/tts sends the chosen id upstream.

/** A Fish Audio reference id is 32 hex characters. Anything else is not a voice. */
export const FISH_REFERENCE_ID_PATTERN = /^[a-f0-9]{32}$/i;

/**
 * Voices trained in the Fish Audio account behind Fish_API_KEY. Adding a voice
 * there and listing it here is all it takes to offer it in Chatbot Settings.
 */
export const FISH_VOICES = [
  { id: "737b80e271894878b6923887273df8f2", label: "Sadaqat (Male, clear & friendly)" },
  { id: "494ba7c1f2a543e5a2b9e311da62bb7e", label: "Agent347 (Male, confident & conversational)" },
  { id: "b3afc03f0e7f4158abe1dcddd3b98a50", label: "Abdul Moid (Male, calm & measured)" },
];

/** Spoken whenever a config holds no usable voice. */
export const DEFAULT_FISH_REFERENCE_ID = FISH_VOICES[0].id;

export function isFishReferenceId(value) {
  return FISH_REFERENCE_ID_PATTERN.test(String(value || "").trim());
}

/**
 * Configs saved before the move to Fish still hold Amazon Polly or OpenAI voice
 * names ("ash", "Joanna", "marin"). None of those is a reference id, so they read
 * as the default voice rather than being sent upstream as an unknown id.
 */
export function normalizeFishVoice(value) {
  const candidate = String(value || "").trim();
  return isFishReferenceId(candidate) ? candidate : DEFAULT_FISH_REFERENCE_ID;
}
