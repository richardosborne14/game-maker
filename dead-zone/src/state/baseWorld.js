export const BASE_WORLD = {
  character: {
    name: "",
    hp: 100,
    maxHp: 100,
    stamina: 100,
    wounds: [],
  },
  inventory: ["battered crowbar", "half-full water bottle", "disposable lighter"],
  location: {
    name: "Abandoned mas, Vallée de la Vézère",
    description: "Limestone walls cracked and vine-eaten. Dawn bleeds through broken shutters.",
    exits: ["D706 road heading south", "dense oak forest north", "collapsed barn 50m east"],
  },
  resources: { food: 1, water: 1, meds: 0, fuel: 0 },
  threats: [],
  noiseLevel: 0,
  visitedLocations: [],
  worldFacts: [
    "Dordogne valley France 2031 Year 3 of the Collapse",
    "Infected move slowly alone but hunt by sound and smell — packs of 5+ are lethal",
    "Montignac town centre is overrun — the caves became mass graves in Year 1",
    "Survivor camp near Les Eyzies — rumoured doctor and shortwave radio",
    "Diesel fuel and antibiotics more valuable than gold",
    "Night is extremely dangerous — dawn gives the most cover",
  ],
  turn: 0,
  timeOfDay: "dawn",
  sessionGoal: "",
};

/**
 * Apply wound damage ticks before each Oracle call.
 * Returns { world: updatedWorld, messages: string[] }
 */
export function applyWoundTicks(world) {
  if (!world.character.wounds || world.character.wounds.length === 0) {
    return { world, messages: [] };
  }

  let hp = world.character.hp;
  const tickMessages = [];

  const updatedWounds = world.character.wounds.map((w) => {
    const wound = { ...w, turnsActive: (w.turnsActive || 0) + 1 };

    if (wound.type === "bleeding") {
      const dmg = wound.severity || 1;
      hp -= dmg;
      tickMessages.push(`Bleeding: -${dmg} HP`);
    } else if (wound.type === "bite") {
      hp -= 2;
      tickMessages.push("Bite wound: -2 HP");
      if (wound.turnsActive >= 4) {
        wound.type = "infected_bite";
        tickMessages.push("⚠ Bite wound INFECTED — losing 5 HP/turn");
      }
    } else if (wound.type === "infected_bite") {
      hp -= 5;
      tickMessages.push("Infected bite: -5 HP");
    }

    return wound;
  });

  return {
    world: {
      ...world,
      character: {
        ...world.character,
        hp: Math.max(0, hp),
        wounds: updatedWounds,
      },
    },
    messages: tickMessages,
  };
}

export const WOUND_COLORS = {
  bleeding: "#c43030",
  bite: "#8b1010",
  infected_bite: "#cc0000",
  fracture: "#c46030",
  exhaustion: "#5a5a5a",
};

export const WOUND_LABELS = {
  bleeding: "BLEEDING",
  bite: "BITE",
  infected_bite: "INFECTED",
  fracture: "FRACTURE",
  exhaustion: "EXHAUSTED",
};
