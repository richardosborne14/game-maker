/**
 * Starwish — base world state
 *
 * Stats:
 *   heart    (0-100) — romance affection with love interest
 *   bond     (0-100) — friendship with best friend
 *   courage  (0-100) — heroine's self-confidence
 *   mystery  (0-100) — story tension; when it fills, climax triggers
 *
 * chapter: 1-4
 * storyBeat: 0-N within chapter
 * turn: total turns (target 10-20 for 15-min session)
 */
export const BASE_WORLD = {
  stats: {
    heart:   20,
    bond:    20,
    courage: 30,
    mystery: 0,
  },
  chapter: 1,
  storyBeat: 0,
  turn: 0,
  timeOfDay: "morning",
  location: {
    name: "The Summer Court, Grand Terrace",
    description: "Warm stone balustrades draped in wisteria, the kingdom spread below in golden morning light.",
  },
  // Characters — populated from CharacterCreator before game starts
  protagonist: null,   // { name, appearance, outfit, personality, seed, portraitUrl }
  loveInterest: null,  // { name, appearance, personality, seed, portraitUrl }
  bestFriend: null,    // { name, appearance, personality, seed, portraitUrl }
  // Active scene — which characters are visible and who is speaking
  presentCharacters: [],  // array of role strings: "protagonist"|"loveInterest"|"bestFriend"
  speaker: null,          // role string or null (narrator)
  sessionGoal: "",
  // Narrative log
  worldFacts: [
    "The Summer Court of Valdorne — an enchanted kingdom of flowering spires and moonlit gardens",
    "Once every seven years, the Starwish Festival brings nobles from across the realm to the Grand Terrace",
    "The Silver Prince is kind but guarded — he hides a secret about the stars",
    "The Best Friend is spirited and loyal, but a rumour threatens to pull her away",
    "An ancient prophecy written in stardust speaks of a girl who will change the kingdom's fate",
  ],
};

/**
 * Merge an Oracle updatedState safely onto the current world.
 */
export function mergeWorld(current, updatedState) {
  if (!updatedState) return current;
  const us = updatedState;
  return {
    ...current,
    ...us,
    stats: {
      ...current.stats,
      ...(us.stats ?? {}),
      // Clamp all stats 0-100
      heart:   Math.max(0, Math.min(100, us.stats?.heart   ?? current.stats.heart)),
      bond:    Math.max(0, Math.min(100, us.stats?.bond    ?? current.stats.bond)),
      courage: Math.max(0, Math.min(100, us.stats?.courage ?? current.stats.courage)),
      mystery: Math.max(0, Math.min(100, us.stats?.mystery ?? current.stats.mystery)),
    },
    // Preserve character objects (Oracle doesn't rebuild them)
    protagonist:  current.protagonist,
    loveInterest: current.loveInterest,
    bestFriend:   current.bestFriend,
    // Oracle can update these
    presentCharacters: us.presentCharacters ?? current.presentCharacters,
    speaker:           us.speaker           ?? current.speaker,
    location:          us.location          ?? current.location,
    worldFacts:        current.worldFacts,
    sessionGoal:       current.sessionGoal,
  };
}

export const STAT_CONFIG = {
  heart: {
    label: "Heart",
    icon: "💖",
    color: "#e87090",
    description: "Romance with the prince",
  },
  bond: {
    label: "Bond",
    icon: "🌸",
    color: "#c878a8",
    description: "Friendship with your bestie",
  },
  courage: {
    label: "Courage",
    icon: "✨",
    color: "#f0b840",
    description: "Your inner strength",
  },
  mystery: {
    label: "Mystery",
    icon: "🌙",
    color: "#8878d8",
    description: "Story tension — climax at 100",
  },
};

export const CHAPTER_TITLES = {
  1: "Arrival",
  2: "Warmth",
  3: "Storm",
  4: "Resolution",
};

export const CHAPTER_SUBTITLES = {
  1: "A new world opens its doors…",
  2: "Hearts begin to speak in whispers…",
  3: "When everything changes…",
  4: "Some stories end in stars…",
};
