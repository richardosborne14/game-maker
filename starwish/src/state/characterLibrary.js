/**
 * Character Library — persists characters in localStorage.
 * Each character: { id, role, name, appearance, outfit, personality, seed, portraitUrl, createdAt }
 * role: "protagonist" | "loveInterest" | "bestFriend"
 */
const KEY = "starwish_characters";

export function loadLibrary() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveCharacter(char) {
  const lib = loadLibrary();
  const idx = lib.findIndex((c) => c.id === char.id);
  if (idx >= 0) {
    lib[idx] = char;
  } else {
    lib.push({ ...char, id: char.id || `${Date.now()}_${Math.random().toString(36).slice(2)}` });
  }
  localStorage.setItem(KEY, JSON.stringify(lib));
  return lib;
}

export function deleteCharacter(id) {
  const lib = loadLibrary().filter((c) => c.id !== id);
  localStorage.setItem(KEY, JSON.stringify(lib));
  return lib;
}

export function getByRole(role) {
  return loadLibrary().filter((c) => c.role === role);
}

export function makeNewCharacter(role) {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
    role,
    name: "",
    appearance: {
      hairColor: "brown",
      hairStyle: "long wavy",
      eyeColor: "hazel",
      skinTone: "medium",
    },
    outfit: role === "protagonist" ? "silk gown" : role === "loveInterest" ? "royal coat" : "adventurer's vest",
    personality: "kind",
    seed: Math.floor(Math.random() * 2147483647),
    portraitUrl: null,
    createdAt: Date.now(),
  };
}

/** Build the Gemini image prompt for a character portrait */
export function buildPortraitPrompt(char) {
  const { name, appearance, outfit, personality, role } = char;
  const roleDesc = role === "loveInterest"
    ? "silver prince, gentle and handsome"
    : role === "bestFriend"
    ? "spirited teenage girl, loyal best friend"
    : "teenage girl heroine";

  return (
    `${roleDesc}, ${appearance.hairStyle} ${appearance.hairColor} hair, ` +
    `${appearance.eyeColor} eyes, ${appearance.skinTone} skin, ` +
    `wearing ${outfit}, ${personality} expression, ` +
    `${name ? `character named ${name}, ` : ""}` +
    `full body portrait, Studio Ghibli anime style, ` +
    `soft watercolour pixel art, warm pastel colours, dreamy fantasy kingdom setting, ` +
    `isolated character on pure white background, no background scenery, ` +
    `clean white background, portrait orientation, looking slightly toward viewer`
  );
}
