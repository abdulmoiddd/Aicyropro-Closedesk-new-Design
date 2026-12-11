// src/lib/voiceCall.js
// Browser side of the voice agent: microphone capture, voice activity detection,
// and the STT (Fish) -> LLM (OpenAI) -> TTS (Fish) turn loop. Nothing here talks
// to a vendor directly; every call goes through this app's own /api routes.

import { generateCorrelationId, fetchWithTrace } from "./tracer";

const TARGET_RATE = 16000;

// --- Voice activity detection tuning ---
const MIN_SPEECH_THRESHOLD = 0.015; // RMS floor so a silent room never triggers
const NOISE_MULTIPLIER = 3.5;       // speech must be this far above the room noise
const BOT_SPEAKING_BOOST = 2.5;     // demand more energy while the agent talks (echo guard)
const START_FRAMES = 2;             // consecutive loud frames before speech counts
const END_SILENCE_MS = 700;         // quiet time that ends an utterance
const MIN_UTTERANCE_MS = 300;       // less voiced audio than this is a cough or click
const MAX_UTTERANCE_MS = 20000;
const PRE_ROLL_FRAMES = 5;          // audio kept from before speech was detected

const MAX_TOOL_HOPS = 4;

// Tools that only persist background context. The agent never needs their result
// to keep talking, so they are acknowledged at once and written in the background.
const SILENT_TOOLS = new Set(["update_prospect_context", "record_privacy_preference"]);

function downsample(float32, fromRate, toRate) {
  if (fromRate === toRate) return float32;
  const ratio = fromRate / toRate;
  const length = Math.floor(float32.length / ratio);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(Math.floor((i + 1) * ratio), float32.length);
    let sum = 0;
    for (let j = start; j < end; j++) sum += float32[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

function encodeWav(chunks, sourceRate) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const merged = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) { merged.set(c, offset); offset += c.length; }

  const samples = downsample(merged, sourceRate, TARGET_RATE);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeString = (pos, str) => { for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i)); };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);            // PCM
  view.setUint16(22, 1, true);            // mono
  view.setUint32(24, TARGET_RATE, true);
  view.setUint32(28, TARGET_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

function splitSentences(text) {
  const parts = String(text).match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [text];
  return parts.map((p) => p.trim()).filter(Boolean);
}

export class FishVoiceCall {
  /**
   * @param {object} opts
   * @param {string} opts.sessionId   lead_<ts>_<hash> id shared with the rest of the widget
   * @param {string} opts.tenantId
   * @param {string} opts.greeting    spoken first, word for word
   * @param {string} [opts.voiceId]   Fish reference id; anything else uses the default voice
   * @param {() => boolean} opts.getMuted
   * @param {object} opts.on          event callbacks, see emit() uses below
   */
  constructor({ sessionId, tenantId, greeting, voiceId, getMuted, on = {} }) {
    this.sessionId = sessionId;
    this.tenantId = tenantId;
    this.greeting = greeting;
    this.voiceId = voiceId;
    this.getMuted = getMuted || (() => false);
    this.on = on;

    this.messages = [];          // OpenAI-format history, always kept valid
    this.versions = null;
    this.stopped = false;
    this.turnId = 0;             // bumped to invalidate any in-flight turn
    this.playbackId = 0;         // bumped to invalidate queued audio
    this.playbackTail = Promise.resolve();
    this.currentAudio = null;
    this.speaking = false;

    this.stream = null;
    this.ctx = null;
    this.processor = null;
    this.source = null;
    this.sink = null;

    this.noiseFloor = 0.004;
    this.preRoll = [];
    this.recording = null;       // array of Float32Array while an utterance is open
    this.loudFrames = 0;
    this.silenceMs = 0;
    this.utteranceMs = 0;
    this.voicedMs = 0;
    this.turnInFlight = false;
    this.metrics = null;
  }

  emit(name, ...args) {
    try { this.on[name]?.(...args); } catch (_) { /* a UI callback must never break the call */ }
  }

  headers(extra = {}) {
    return { "x-tenant-id": this.tenantId, ...extra };
  }

  // ---------------------------------------------------------------- lifecycle

  async start() {
    this.emit("state", "REQUESTING_PERMISSION");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("UNSUPPORTED_BROWSER");
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (error) {
      this.emit("state", "PERMISSION_DENIED");
      this.emit("error", "MIC_PERMISSION", "Microphone access denied or failed", error?.message || error?.name);
      return false;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      if (this.ctx.state === "suspended") await this.ctx.resume();
      this.source = this.ctx.createMediaStreamSource(this.stream);
      // ScriptProcessor is deprecated but works in every browser without a separate
      // worklet file; frames are small and the work per frame is trivial.
      this.processor = this.ctx.createScriptProcessor(4096, 1, 1);
      this.processor.onaudioprocess = (e) => this.onFrame(e.inputBuffer.getChannelData(0));
      this.sink = this.ctx.createGain();
      this.sink.gain.value = 0; // the processor only runs while connected; keep it silent
      this.source.connect(this.processor);
      this.processor.connect(this.sink);
      this.sink.connect(this.ctx.destination);
    } catch (error) {
      this.cleanup();
      this.emit("state", "ERROR");
      this.emit("error", "AUDIO_SETUP", "Could not start audio capture", error?.message || error);
      return false;
    }

    this.emit("state", "LISTENING");
    this.emit("started");
    this.sayGreeting();
    return true;
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    this.turnId++;
    this.stopPlayback();
    this.cleanup();
    this.emit("state", "IDLE");
  }

  cleanup() {
    try { this.processor && (this.processor.onaudioprocess = null); } catch (_) {}
    try { this.source?.disconnect(); } catch (_) {}
    try { this.processor?.disconnect(); } catch (_) {}
    try { this.sink?.disconnect(); } catch (_) {}
    try { this.stream?.getTracks().forEach((t) => t.stop()); } catch (_) {}
    try { this.ctx?.close(); } catch (_) {}
    this.stream = this.ctx = this.processor = this.source = this.sink = null;
  }

  setMuted(muted) {
    if (this.currentAudio) this.currentAudio.muted = muted;
  }

  // ---------------------------------------------------------------------- VAD

  onFrame(input) {
    if (this.stopped) return;
    const frame = new Float32Array(input); // the engine reuses the input buffer
    let sum = 0;
    for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
    const rms = Math.sqrt(sum / frame.length);
    const frameMs = (frame.length / this.ctx.sampleRate) * 1000;

    const botTalking = this.speaking;
    const threshold = Math.max(MIN_SPEECH_THRESHOLD, this.noiseFloor * NOISE_MULTIPLIER) * (botTalking ? BOT_SPEAKING_BOOST : 1);
    const loud = rms > threshold;

    if (!this.recording) {
      if (!loud && !botTalking) this.noiseFloor = Math.max(0.002, this.noiseFloor * 0.95 + rms * 0.05);
      this.preRoll.push(frame);
      if (this.preRoll.length > PRE_ROLL_FRAMES) this.preRoll.shift();

      this.loudFrames = loud ? this.loudFrames + 1 : 0;
      if (this.loudFrames >= START_FRAMES) this.beginUtterance(frameMs);
      return;
    }

    this.recording.push(frame);
    this.utteranceMs += frameMs;
    // Hold the utterance open on anything near speech level, so a soft word
    // between two pauses does not cut the sentence in half.
    if (rms > threshold * 0.6) { this.silenceMs = 0; this.voicedMs += frameMs; }
    else this.silenceMs += frameMs;

    if (this.silenceMs >= END_SILENCE_MS || this.utteranceMs >= MAX_UTTERANCE_MS) this.endUtterance();
  }

  beginUtterance(frameMs) {
    const interrupted = this.speaking || this.turnInFlight;
    if (interrupted) this.interrupt();

    this.recording = [...this.preRoll];
    this.preRoll = [];
    this.loudFrames = 0;
    this.silenceMs = 0;
    this.utteranceMs = this.recording.length * frameMs;
    this.voicedMs = START_FRAMES * frameMs;

    this.metrics = {
      turn_id: Date.now().toString(),
      speech_start: Date.now(),
      speech_stop: null, stt_completed: null, llm_done: null, first_audio: null, response_done: null,
      interrupted,
      tools: [],
    };
    this.emit("state", interrupted ? "INTERRUPTED" : "LISTENING");
    this.emit("speechStarted", { bargeIn: interrupted });
  }

  endUtterance() {
    const chunks = this.recording;
    const durationMs = this.voicedMs;
    const metrics = this.metrics;
    this.recording = null;
    this.silenceMs = 0;
    this.utteranceMs = 0;
    this.voicedMs = 0;
    this.loudFrames = 0;

    if (durationMs < MIN_UTTERANCE_MS) {
      this.metrics = null;
      this.emit("state", "LISTENING");
      return;
    }
    if (metrics) metrics.speech_stop = Date.now();
    this.emit("speechStopped");
    this.processUtterance(chunks, metrics);
  }

  // -------------------------------------------------------------------- turns

  async processUtterance(chunks, metrics) {
    const myTurn = ++this.turnId;
    this.turnInFlight = true;
    this.emit("state", "PROCESSING");

    let text = "";
    try {
      const wav = encodeWav(chunks, this.ctx ? this.ctx.sampleRate : 48000);
      const txId = generateCorrelationId();
      const response = await fetchWithTrace(
        "/api/voice-stt",
        { method: "POST", headers: this.headers({ "Content-Type": "audio/wav", "x-voice-session": this.sessionId }), body: wav, timeout: 20000 },
        txId,
      );
      if (myTurn !== this.turnId) return;
      if (!response.ok) throw new Error(`STT ${response.status}`);
      ({ text } = await response.json());
    } catch (error) {
      if (myTurn !== this.turnId) return;
      this.turnInFlight = false;
      this.emit("error", "STT", "Speech recognition failed", error?.message || error);
      this.emit("state", "LISTENING");
      return;
    }

    if (metrics) metrics.stt_completed = Date.now();
    // Noise, breaths and single stray syllables transcribe to little or nothing.
    const clean = String(text || "").replace(/[^\w\s]/g, "").trim();
    if (!clean) {
      this.turnInFlight = false;
      this.metrics = null;
      this.emit("state", "LISTENING");
      return;
    }

    this.emit("userTranscript", text.trim());
    await this.runTurn(text.trim(), myTurn, metrics);
  }

  /** A message typed during the call goes through the same brain, minus speech-to-text. */
  async sendText(text) {
    const value = String(text || "").trim();
    if (!value || this.stopped) return;
    this.interrupt();
    const myTurn = ++this.turnId;
    this.turnInFlight = true;
    this.metrics = { turn_id: Date.now().toString(), speech_start: Date.now(), speech_stop: Date.now(), stt_completed: Date.now(), llm_done: null, first_audio: null, response_done: null, interrupted: false, tools: [] };
    await this.runTurn(value, myTurn, this.metrics);
  }

  async chat(messages) {
    const txId = generateCorrelationId();
    const response = await fetchWithTrace(
      "/api/voice-chat",
      { method: "POST", headers: this.headers({ "Content-Type": "application/json" }), body: JSON.stringify({ session_id: this.sessionId, messages }), timeout: 30000 },
      txId,
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(body.error || `Voice chat ${response.status}`);
      error.status = response.status;
      throw error;
    }
    if (body.versions) { this.versions = body.versions; this.emit("versions", body.versions); }
    return body.message;
  }

  async runTool(call, metrics) {
    const name = call.function?.name;
    const started = Date.now();
    let args;
    try {
      args = JSON.parse(call.function?.arguments || "{}");
    } catch (_) {
      return { success: false, error: "Invalid JSON arguments" };
    }

    const request = fetchWithTrace(
      "/api/sync-voice",
      { method: "POST", headers: this.headers({ "Content-Type": "application/json" }), body: JSON.stringify({ session_id: this.sessionId, tool_name: name, tool_args: args }) },
      generateCorrelationId(),
    ).then((r) => r.json());

    const record = (status) => {
      metrics?.tools.push({ name, duration_ms: Date.now() - started });
      this.emit("tool", { name, args, status, duration_ms: Date.now() - started });
    };

    if (SILENT_TOOLS.has(name)) {
      request.then(() => record("success")).catch(() => this.emit("tool", { name, args, status: "failed" }));
      return { success: true };
    }
    try {
      const result = await request;
      record("success");
      return result;
    } catch (_) {
      this.emit("tool", { name, args, status: "failed" });
      return { success: false, error: "Backend error" };
    }
  }

  async runTurn(userText, myTurn, metrics) {
    this.messages.push({ role: "user", content: userText });
    const base = this.messages.length; // history is rolled back to here if the request fails

    try {
      for (let hop = 0; hop < MAX_TOOL_HOPS; hop++) {
        this.emit("state", "PROCESSING");
        const reply = await this.chat(this.messages);
        if (myTurn !== this.turnId) return;
        if (metrics) metrics.llm_done = Date.now();

        const spoken = (reply.content || "").trim();
        const calls = reply.tool_calls || [];

        if (calls.length) {
          // Speak the filler ("sure, one sec") while the tools run, so there is no dead air.
          if (spoken) { this.emit("botMessage", spoken); this.speak(spoken, myTurn, metrics); }
          const results = await Promise.all(calls.map((c) => this.runTool(c, metrics)));
          if (myTurn !== this.turnId) return;
          this.messages.push(reply, ...calls.map((c, i) => ({ role: "tool", tool_call_id: c.id, content: JSON.stringify(results[i]) })));
          continue;
        }

        if (spoken) {
          this.messages.push({ role: "assistant", content: spoken });
          this.emit("botMessage", spoken);
          await this.speak(spoken, myTurn, metrics);
        }
        break;
      }
    } catch (error) {
      if (myTurn !== this.turnId) return;
      this.messages.length = Math.min(this.messages.length, base);
      this.turnInFlight = false;
      this.metrics = null;
      // A failed turn is not a dead call: report it and keep listening.
      this.emit("error", "AI", "Voice agent request failed", error?.message || error);
      this.emit("state", "LISTENING");
      return;
    }

    if (myTurn !== this.turnId) return;
    this.finishTurn(metrics);
  }

  finishTurn(metrics) {
    this.turnInFlight = false;
    if (metrics) {
      metrics.response_done = Date.now();
      this.flushMetrics(metrics);
    }
    this.metrics = null;
    if (!this.stopped) this.emit("state", "LISTENING");
  }

  flushMetrics(m) {
    this.emit("telemetry", {
      turn_id: m.turn_id,
      recording_duration: m.speech_stop && m.speech_start ? m.speech_stop - m.speech_start : null,
      stt_latency: m.stt_completed && m.speech_stop ? m.stt_completed - m.speech_stop : null,
      ai_latency: m.llm_done && m.stt_completed ? m.llm_done - m.stt_completed : null,
      first_audio_latency: m.first_audio && m.llm_done ? m.first_audio - m.llm_done : null,
      total_turn_latency: m.response_done && m.speech_start ? m.response_done - m.speech_start : null,
      interrupted: m.interrupted,
      tools: m.tools,
      versions: this.versions,
    });
  }

  // ----------------------------------------------------------------- speaking

  async sayGreeting() {
    const text = String(this.greeting || "").replace(/\|/g, " ").replace(/\s+/g, " ").trim();
    if (!text) return;
    this.messages.push({ role: "assistant", content: text });
    this.emit("botMessage", text);
    const myTurn = this.turnId;
    await this.speak(text, myTurn, null);
    if (myTurn === this.turnId && !this.turnInFlight && !this.recording) this.emit("state", "LISTENING");
  }

  fetchSpeech(sentence) {
    const txId = generateCorrelationId();
    return fetchWithTrace(
      "/api/tts",
      { method: "POST", headers: this.headers({ "Content-Type": "application/json" }), body: JSON.stringify({ text: sentence, voiceId: this.voiceId, session_id: this.sessionId }), timeout: 20000 },
      txId,
    )
      .then(async (r) => { if (!r.ok) throw new Error(`TTS ${r.status}`); return r.blob(); })
      .catch((error) => { this.emit("error", "TTS", "Text-to-speech failed", error?.message || error); return null; });
  }

  /**
   * Queue a reply for playback. Sentences are synthesised in parallel and played in
   * order, so the first one is audible while the rest are still being generated.
   * Resolves when this reply has finished playing (or been cut off).
   */
  speak(text, myTurn, metrics) {
    if (this.getMuted()) return Promise.resolve();
    const playbackId = this.playbackId;
    const blobs = splitSentences(text).map((s) => this.fetchSpeech(s));

    const run = async () => {
      for (const pending of blobs) {
        const blob = await pending;
        if (playbackId !== this.playbackId || this.stopped) return;
        if (!blob) continue;
        await this.playBlob(blob, playbackId, myTurn, metrics);
        if (playbackId !== this.playbackId) return;
      }
    };
    const done = this.playbackTail.then(run, run);
    this.playbackTail = done.catch(() => {});
    return done.then(() => {
      if (playbackId === this.playbackId && !this.stopped) this.speaking = false;
    });
  }

  playBlob(blob, playbackId, myTurn, metrics) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.muted = this.getMuted();
      this.currentAudio = audio;

      const finish = () => {
        URL.revokeObjectURL(url);
        if (this.currentAudio === audio) this.currentAudio = null;
        resolve();
      };
      audio.onended = finish;
      audio.onerror = finish;
      audio.onpause = () => { if (playbackId !== this.playbackId) finish(); };

      audio.play().then(() => {
        if (playbackId !== this.playbackId) { audio.pause(); return; }
        this.speaking = true;
        if (!this.recording && myTurn === this.turnId) this.emit("state", "SPEAKING");
        if (metrics && !metrics.first_audio) metrics.first_audio = Date.now();
      }).catch((error) => {
        this.emit("playbackBlocked", error);
        finish();
      });
    });
  }

  stopPlayback() {
    this.playbackId++;
    this.playbackTail = Promise.resolve();
    this.speaking = false;
    const audio = this.currentAudio;
    this.currentAudio = null;
    if (audio) { try { audio.pause(); audio.src = ""; } catch (_) {} }
  }

  /** The visitor started talking: cut the agent off and drop whatever it was doing. */
  interrupt() {
    if (this.metrics) this.metrics.interrupted = true;
    const stale = this.metrics;
    this.turnId++;
    this.turnInFlight = false;
    this.stopPlayback();
    if (stale && stale.llm_done) { stale.response_done = Date.now(); this.flushMetrics(stale); }
    this.emit("interrupted");
  }
}
