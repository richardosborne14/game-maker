/**
 * Character Library — persists characters in localStorage.
 *
 * Each character: {
 *   id, role, name,
 *   appearance: { hairColor, hairStyle, eyeColor, skinTone, accessories[], appearanceNotes },
 *   outfit, outfitNotes,
 *   personality, personalityNotes,
 *   seed,                   // stable visual seed — keeps Gemini consistent across poses
 *   portraitUrl,            // legacy / default neutral pose
 *   portraits: { neutral, happy, surprised, sad, determined, embarrassed, thoughtful, delighted },
 *   createdAt
 * }
 * role: "protagonist" | "loveInterest" | "bestFriend"
 */
const KEY = "starwish_characters";

export const POSES = [
  "neutral",
  "happy",
  "surprised",
  "sad",
  "determined",
  "embarrassed",
  "thoughtful",
  "delighted",
];

/** Short cue Gemini gets appended to the portrait prompt for this pose. */
export const POSE_DESCRIPTORS = {
  neutral:     "calm gentle expression, relaxed pose, soft warm smile",
  happy:       "warm bright smile, eyes lit up with joy, hands clasped lightly",
  surprised:   "wide-eyed surprise, mouth slightly open, hands raised in gentle astonishment",
  sad:         "wistful sad expression, eyes lowered, shoulders soft, a quiet stillness",
  determined:  "set jaw, focused brave eyes, hands in confident fists, chin lifted",
  embarrassed: "soft blush across cheeks, shy half-smile, eyes glancing away, hands fidgeting",
  thoughtful:  "thoughtful gaze, finger near chin, lost in gentle reflection",
  delighted:   "delighted laugh, eyes crinkled with joy, head tilted, mouth open in laughter",
};

/**
 * Strip portrait data URLs before persisting — portraits are regenerated on demand
 * each session from the character seed, so we never need to store them.
 */
function stripPortraits(char) {
  // eslint-disable-next-line no-unused-vars
  const { portraitUrl, portraits, ...rest } = char;
  return { ...rest, portraitUrl: null, portraits: {} };
}

/**
 * Migrate an already-loaded library in place — removes any portrait blobs that
 * were saved by older versions of the app. Writes back only if something changed.
 *
 * Uses removeItem → setItem so the write always succeeds even if the old entry
 * was so large that a plain setItem would immediately exceed quota again.
 */
function migrateLibrary(lib) {
  let changed = false;
  const migrated = lib.map((c) => {
    const hasPortrait = c.portraitUrl || (c.portraits && Object.keys(c.portraits).length > 0);
    if (hasPortrait) { changed = true; return stripPortraits(c); }
    return c;
  });
  if (changed) {
    try {
      // Delete the old (possibly huge) entry first so we don't fight the quota.
      localStorage.removeItem(KEY);
      localStorage.setItem(KEY, JSON.stringify(migrated));
    } catch {
      // Absolute last resort — wipe the key entirely so the app can start fresh.
      try { localStorage.removeItem(KEY); } catch { /* nothing we can do */ }
    }
  }
  return migrated;
}

export function loadLibrary() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return migrateLibrary(raw);
  } catch {
    return [];
  }
}

export function saveCharacter(char) {
  const slim = stripPortraits(char);
  const lib  = loadLibrary();
  const idx  = lib.findIndex((c) => c.id === slim.id);
  if (idx >= 0) {
    lib[idx] = slim;
  } else {
    lib.push({ ...slim, id: slim.id || `${Date.now()}_${Math.random().toString(36).slice(2)}` });
  }

  const persist = (data) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "QuotaExceededError")) throw e;
      return false;
    }
  };

  if (!persist(lib)) {
    // Step 1: wipe the old entry entirely so the quota is freed, then rewrite.
    console.warn("[characterLibrary] localStorage quota exceeded — clearing old entry and retrying.");
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    if (!persist(lib)) {
      // Step 2: still failing — keep only the most recent 3 characters (including this one).
      const trimmed = lib
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 3);
      try { localStorage.removeItem(KEY); } catch { /* ignore */ }
      if (!persist(trimmed)) {
        // Step 3: absolute last resort — just save this one character.
        console.error("[characterLibrary] Persistent quota issue — saving only current character.");
        try { localStorage.removeItem(KEY); } catch { /* ignore */ }
        persist([slim]);
      }
    }
  }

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
      accessories: [],         // e.g. ["silver tiara", "moonstone necklace"]
      appearanceNotes: "",     // freeform e.g. "freckles across her nose"
    },
    outfit: role === "protagonist" ? "silk gown" : role === "loveInterest" ? "royal coat" : "adventurer's vest",
    outfitNotes: "",           // freeform e.g. "with embroidered stars at the hem"
    personality: "kind",
    personalityNotes: "",      // freeform e.g. "loves making up silly songs"
    seed: Math.floor(Math.random() * 2147483647),
    portraitUrl: null,         // legacy field — also kept in sync with portraits.neutral
    portraits: {},             // pose → data url
    createdAt: Date.now(),
  };
}

/** Build the descriptive core of the character — used by all pose prompts so Gemini stays consistent. */
function buildCharacterCore(char) {
  const { name, appearance, outfit, outfitNotes, personality, personalityNotes, role } = char;
  const roleDesc = role === "loveInterest"
    ? "young handsome silver prince, gentle and noble"
    : role === "bestFriend"
    ? "spirited teenage girl, loyal best friend"
    : "teenage girl heroine";

  const accessories = (appearance.accessories || []).filter(Boolean).join(", ");
  const accessoryStr = accessories ? `wearing ${accessories}, ` : "";
  const outfitStr = outfit + (outfitNotes ? ` (${outfitNotes})` : "");
  const apprNotesStr = appearance.appearanceNotes ? `${appearance.appearanceNotes}, ` : "";
  const persStr = personalityNotes
    ? `${personality} (${personalityNotes})`
    : personality;

  return (
    `${roleDesc}, ${appearance.hairStyle} ${appearance.hairColor} hair, ` +
    `${appearance.eyeColor} eyes, ${appearance.skinTone} skin, ` +
    `${apprNotesStr}` +
    `wearing ${outfitStr}, ${accessoryStr}` +
    `${persStr} demeanour` +
    `${name ? `, character named ${name}` : ""}`
  );
}

const STYLE_TAIL =
  ", full body portrait, Studio Ghibli anime style, soft watercolour pixel art, " +
  "warm pastel colours, dreamy fantasy kingdom, isolated character on pure white background, " +
  "no background scenery, clean white background, portrait orientation, looking slightly toward viewer";

/** Build the Gemini image prompt for the default neutral portrait. */
export function buildPortraitPrompt(char) {
  return buildCharacterCore(char) + ", " + POSE_DESCRIPTORS.neutral + STYLE_TAIL;
}

/** Build a pose-specific prompt — same character core, swapped expression cue. */
export function buildPosePortraitPrompt(char, pose) {
  const cue = POSE_DESCRIPTORS[pose] || POSE_DESCRIPTORS.neutral;
  return buildCharacterCore(char) + ", " + cue + STYLE_TAIL;
}

/** Get the right URL for a character at a given pose, with graceful fallback. */
export function portraitForPose(char, pose) {
  if (!char) return null;
  return (
    char.portraits?.[pose] ||
    char.portraits?.neutral ||
    char.portraitUrl ||
    null
  );
}
