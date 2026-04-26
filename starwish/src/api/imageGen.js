// Route through Vite dev proxy → no CORS issues from browser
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
 * Generate a character portrait (default neutral).
 * Tries transparent background first; falls back to chroma-key (#FF00FF).
 */
export async function generatePortrait(prompt, seed = null) {
  const transparentPrompt = prompt + ", transparent background, PNG with alpha channel";
  const url = await _generate(transparentPrompt, seed, true);
  if (url) return url;

  const chromaPrompt = prompt + ", pure magenta #FF00FF solid flat background, no shadows";
  const chromaUrl = await _generate(chromaPrompt, seed, true);
  if (chromaUrl) return chromaKeyStrip(chromaUrl);

  return null;
}

/**
 * Generate a portrait of the same character at a different pose / expression.
 * IMPORTANT: pass the same seed as the original portrait — Gemini will keep
 * face shape, hair, outfit, palette consistent and just shift the expression.
 *
 * `posePrompt` is the full pose-specific prompt (built via buildPosePortraitPrompt).
 */
export async function generatePosePortrait(posePrompt, seed) {
  const transparentPrompt = posePrompt + ", same character, same outfit, same hair, " +
    "consistent with previous portrait, only the expression and pose change, " +
    "transparent background, PNG with alpha channel";
  const url = await _generate(transparentPrompt, seed, true);
  if (url) return url;

  const chromaPrompt = posePrompt + ", same character, same outfit, same hair, " +
    "consistent with previous portrait, only the expression and pose change, " +
    "pure magenta #FF00FF solid flat background, no shadows";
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
async function chromaKeyStrip(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        // Magenta-ish: high R, low G, high B
        if (r > 200 && g < 80 && b > 200) {
          d[i + 3] = 0;
        }
      }
      ctx.putImageData(id, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
