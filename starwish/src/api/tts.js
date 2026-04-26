/**
 * Text-to-Speech for Starwish narration.
 *
 * Priority:
 *   1. Gemini TTS  (gemini-3.1-flash-tts-preview) — most natural, uses VITE_GEMINI_KEY
 *   2. Google Cloud TTS (Neural2)                  — uses VITE_GOOGLE_TTS_KEY
 *   3. Browser Web Speech API                      — free, built-in, lower quality
 *
 * Usage:
 *   const tts = createTTS();
 *   await tts.speak("Once upon a time…");
 *   tts.stop();
 *   tts.setEnabled(false);  // mute toggle
 *
 * Gemini voices (change GEMINI_VOICE):
 *   Aoede   warm, expressive female storyteller  ← default
 *   Kore    clear, calm female
 *   Puck    light, playful male
 *   Charon  deeper male
 *   Fenrir  gravelly male
 */

// ── Gemini TTS ─────────────────────────────────────────────────────────────
const GEMINI_TTS_MODEL = "gemini-3.1-flash-tts-preview";
const GEMINI_VOICE     = "Aoede";   // warm storyteller — change here if wanted

// ── Google Cloud TTS (legacy fallback) ─────────────────────────────────────
const GOOGLE_TTS_DIRECT = "https://texttospeech.googleapis.com/v1/text:synthesize";
const GOOGLE_VOICE = {
  languageCode: "en-GB",
  name: "en-GB-Neural2-C",
  ssmlGender: "FEMALE",
};
const GOOGLE_AUDIO_CONFIG = {
  audioEncoding: "MP3",
  speakingRate: 0.95,
  pitch: 1.0,
  volumeGainDb: 0,
};

// ── Shared LRU cache (blob URLs) ───────────────────────────────────────────
const cache    = new Map();
const MAX_CACHE = 40;

function cacheSet(key, url) {
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    URL.revokeObjectURL(cache.get(oldest));
    cache.delete(oldest);
  }
  cache.set(key, url);
}

// ── Public factory ─────────────────────────────────────────────────────────
export function createTTS() {
  let audio   = null;   // currently-playing HTMLAudioElement
  let utter   = null;   // currently-playing SpeechSynthesisUtterance
  let enabled = true;
  let onEndCallback = null;

  const stop = () => {
    if (audio) { audio.pause(); audio.src = ""; audio = null; }
    if (utter && typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      utter = null;
    }
  };

  const playUrl = async (url, text, opts) => {
    audio = new Audio(url);
    audio.onended = () => { onEndCallback?.(); audio = null; };
    audio.onerror = () => {
      console.warn("[tts] Audio playback error, falling back to Web Speech");
      speakViaWebSpeech(text, opts);
    };
    try {
      await audio.play();
    } catch (e) {
      console.warn("[tts] play() rejected, falling back:", e.message);
      speakViaWebSpeech(text, opts);
    }
  };

  const speak = async (rawText, opts = {}) => {
    if (!enabled || !rawText) return;
    stop();

    const text = cleanForSpeech(rawText);
    if (!text.trim()) return;
    onEndCallback = opts.onEnd || null;

    // 1. Try Gemini TTS
    const geminiUrl = await synthesizeViaGemini(text).catch((e) => {
      console.warn("[tts] Gemini TTS failed:", e.message);
      return null;
    });
    if (geminiUrl) { await playUrl(geminiUrl, text, opts); return; }

    // 2. Try Google Cloud TTS
    const googleUrl = await synthesizeViaGoogle(text, opts.voice).catch((e) => {
      console.warn("[tts] Google TTS failed:", e.message);
      return null;
    });
    if (googleUrl) { await playUrl(googleUrl, text, opts); return; }

    // 3. Browser Web Speech
    speakViaWebSpeech(text, opts);
  };

  const speakViaWebSpeech = (text, opts) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95; utter.pitch = 1.05; utter.volume = 1.0;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en-GB/i.test(v.lang) && /female|samantha|kate|serena|moira/i.test(v.name)) ||
      voices.find((v) => /en-GB/i.test(v.lang)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang) && /female|samantha|allison|ava/i.test(v.name)) ||
      voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    utter.onend = () => { onEndCallback?.(); utter = null; };
    utter.onerror = () => { utter = null; };
    window.speechSynthesis.speak(utter);
  };

  return {
    speak,
    stop,
    setEnabled(v) { enabled = v; if (!v) stop(); },
    isEnabled: () => enabled,
  };
}

// ── Gemini TTS implementation ──────────────────────────────────────────────
/**
 * Calls gemini-3.1-flash-tts-preview:streamGenerateContent.
 * Returns a blob URL (audio/wav) or null if no key is set.
 *
 * Gemini returns PCM L16 audio at 24 kHz mono — we wrap it in a WAV header
 * so every browser can play it with a plain <audio> element.
 */
async function synthesizeViaGemini(text, voice = GEMINI_VOICE) {
  const key = import.meta.env.VITE_GEMINI_KEY;
  if (!key) return null;

  const cacheKey = `gemini::${voice}::${text}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TTS_MODEL}` +
    `:streamGenerateContent?key=${key}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini TTS HTTP ${res.status} — ${errBody.slice(0, 200)}`);
  }

  // Read the full streamed response body (it arrives as a JSON array)
  const rawText = await res.text();

  // Parse — Gemini wraps streaming chunks in a top-level JSON array
  let chunks;
  try {
    const parsed = JSON.parse(rawText);
    chunks = Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    // Fallback: newline-delimited JSON
    chunks = rawText
      .trim()
      .split(/\r?\n/)
      .map((line) => { try { return JSON.parse(line); } catch { return null; } })
      .filter(Boolean);
  }

  // Collect base64 audio data from each chunk
  const b64Parts = [];
  let mimeType   = "audio/L16;rate=24000";   // Gemini default

  for (const chunk of chunks) {
    const parts = chunk?.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part?.inlineData?.data) {
        b64Parts.push(part.inlineData.data);
        if (part.inlineData.mimeType) mimeType = part.inlineData.mimeType;
      }
    }
  }

  if (b64Parts.length === 0) throw new Error("No audio data in Gemini TTS response");

  // Decode all base64 chunks → single Uint8Array
  const combined    = b64Parts.join("");
  const byteString  = atob(combined);
  const pcm         = new Uint8Array(byteString.length);
  for (let i = 0; i < byteString.length; i++) pcm[i] = byteString.charCodeAt(i);

  // Extract sample rate from mimeType (e.g. "audio/L16;rate=24000")
  const rateMatch = mimeType.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? parseInt(rateMatch[1]) : 24000;

  // Wrap PCM in a WAV container so the browser can play it
  const wav = pcmToWav(pcm, sampleRate);
  const blob = new Blob([wav], { type: "audio/wav" });
  const url  = URL.createObjectURL(blob);

  cacheSet(cacheKey, url);
  return url;
}

// ── Google Cloud TTS implementation (legacy fallback) ──────────────────────
async function synthesizeViaGoogle(text, voiceOverride) {
  const key = import.meta.env.VITE_GOOGLE_TTS_KEY;
  if (!key) return null;

  const voiceName = (voiceOverride || GOOGLE_VOICE).name;
  const cacheKey  = `google::${voiceName}::${text}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const res = await fetch(`${GOOGLE_TTS_DIRECT}?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: { text },
      voice: voiceOverride || GOOGLE_VOICE,
      audioConfig: GOOGLE_AUDIO_CONFIG,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google TTS HTTP ${res.status} — ${errText.slice(0, 160)}`);
  }

  const data = await res.json();
  if (!data.audioContent) throw new Error("No audioContent in Google TTS response");

  const byteString = atob(data.audioContent);
  const buf = new Uint8Array(byteString.length);
  for (let i = 0; i < byteString.length; i++) buf[i] = byteString.charCodeAt(i);

  const blob = new Blob([buf], { type: "audio/mpeg" });
  const url  = URL.createObjectURL(blob);
  cacheSet(cacheKey, url);
  return url;
}

// ── PCM → WAV helper ───────────────────────────────────────────────────────
/**
 * Wraps raw signed-16-bit PCM bytes in a minimal RIFF/WAV header.
 * Gemini returns mono L16 at 24 kHz by default.
 */
function pcmToWav(pcm, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate   = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const buffer     = new ArrayBuffer(44 + pcm.length);
  const view       = new DataView(buffer);

  const str = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

  str(0,  "RIFF");
  view.setUint32(4,  36 + pcm.length,  true);
  str(8,  "WAVE");
  str(12, "fmt ");
  view.setUint32(16, 16,            true);  // PCM chunk size
  view.setUint16(20, 1,             true);  // PCM format
  view.setUint16(22, numChannels,   true);
  view.setUint32(24, sampleRate,    true);
  view.setUint32(28, byteRate,      true);
  view.setUint16(32, blockAlign,    true);
  view.setUint16(34, bitsPerSample, true);
  str(36, "data");
  view.setUint32(40, pcm.length,    true);
  new Uint8Array(buffer, 44).set(pcm);

  return new Uint8Array(buffer);
}

// ── Text cleaner ───────────────────────────────────────────────────────────
function cleanForSpeech(s) {
  return String(s)
    .replace(/\*\*([^*]+)\*\*/g, "$1")   // bold
    .replace(/\*([^*]+)\*/g, "$1")        // italic
    .replace(/_+/g, "")                   // underscores
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'")
    .replace(/—/g, ", ")                  // em-dash → brief pause
    .replace(/\s+/g, " ")
    .trim();
}
