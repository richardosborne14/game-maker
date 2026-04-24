// Route through Vite dev proxy → no CORS issues from browser
const GEMINI_MODEL = "gemini-3.1-flash-image-preview";
const GEMINI_URL = `/api/gemini/v1beta/models/${GEMINI_MODEL}:generateContent`;

let lastImageTime = 0;
const RATE_LIMIT_MS = 2500;

/**
 * Generate a scene image from a text prompt using Gemini.
 * Pass a stable `seed` integer to keep visual style consistent across a session.
 * Returns a base64 data URL string, or null on failure / rate-limit skip.
 */
export async function generateSceneImage(prompt, seed = null) {
  const now = Date.now();
  if (now - lastImageTime < RATE_LIMIT_MS) {
    console.log("[imageGen] Rate limit — skipping image gen");
    return null;
  }
  lastImageTime = now;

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
      console.warn("[imageGen] No image part in Gemini response", JSON.stringify(parts).slice(0, 200));
      return null;
    }

    const { mimeType, data: b64 } = imagePart.inlineData;
    return `data:${mimeType || "image/png"};base64,${b64}`;
  } catch (e) {
    console.warn("[imageGen] Fetch error:", e.message);
    return null;
  }
}
