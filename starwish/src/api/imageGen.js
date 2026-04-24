const GEMINI_MODEL = "gemini-3.1-flash-image-preview";
const GEMINI_URL = `/api/gemini/v1beta/models/${GEMINI_MODEL}:generateContent`;

let lastImageTime = 0;
const RATE_LIMIT_MS = 2500;

/**
 * Generate a scene image from a text prompt.
 * Returns a base64 data URL string, or null on failure / rate-limit skip.
 */
export async function generateSceneImage(prompt, seed = null) {
  return _generate(prompt, seed, false);
}

/**
 * Generate a character portrait.
 * Tries transparent background first; falls back to chroma-key (#FF00FF).
 * Returns a base64 data URL (possibly with transparency via canvas), or null.
 */
export async function generatePortrait(prompt, seed = null) {
  // First attempt: ask for transparent background directly
  const transparentPrompt = prompt + ", transparent background, PNG with alpha channel";
  const url = await _generate(transparentPrompt, seed, true);
  if (url) return url;

  // Second attempt: magenta chroma-key background, strip in canvas
  const chromaPrompt = prompt + ", pure magenta #FF00FF solid flat background, no shadows";
  const chromaUrl = await _generate(chromaPrompt, seed, true);
  if (chromaUrl) return chromaKeyStrip(chromaUrl);

  return null;
}

async function _generate(prompt, seed, skipRateLimit) {
  const now = Date.now();
  if (!skipRateLimit && now - lastImageTime < RATE_LIMIT_MS) {
    console.log("[imageGen] Rate limit — skipping image gen");
    return null;
  }
  if (!skipRateLimit) lastImageTime = now;

  const key = import.meta.env.VITE_GEMINI_KEY;
  if (!key) {
    console.warn("[imageGen] VITE_GEMINI_KEY not set");
    return null;
  }

  try {
    const res = await fetch(`${GEMINI_URL}?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          ...(seed !== null ? { seed } : {}),
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn("[imageGen] Gemini error", res.status, errText.slice(0, 200));
      return null;
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((p) => p.inlineData?.data);

    if (!imagePart) {
      console.warn("[imageGen] No image part in response");
      return null;
    }

    const { mimeType, data: b64 } = imagePart.inlineData;
    return `data:${mimeType || "image/png"};base64,${b64}`;
  } catch (e) {
    console.warn("[imageGen] Fetch error:", e.message);
    return null;
  }
}

/**
 * Strip magenta (#FF00FF) pixels from an image using an off-screen canvas.
 * Returns a new data URL with those pixels transparent.
 */
function chromaKeyStrip(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        // Magenta range — generous tolerance
        if (r > 180 && g < 80 && b > 180) {
          d[i + 3] = 0; // transparent
        }
      }
      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(dataUrl); // fallback: return original
    img.src = dataUrl;
  });
}
