import { useState } from "react";

const THEMES = [
  {
    key: "summer_festival",
    icon: "🌸",
    title: "The Summer Festival",
    teaser: "Lanterns, dancing, the Starwish under wisteria",
    colour: "#e87090",
    sparks: [
      "see the fireworks at midnight",
      "find the lost music box",
      "dance with the prince at sunset",
    ],
  },
  {
    key: "coastal_kingdom",
    icon: "🌊",
    title: "The Coastal Kingdom",
    teaser: "Sea cliffs, pearl divers, a mer-folk secret",
    colour: "#5da9c4",
    sparks: [
      "sail to the island shaped like a star",
      "find the singing seashell",
      "ride a moonlit wave",
    ],
  },
  {
    key: "royal_tournament",
    icon: "🏰",
    title: "The Royal Tournament",
    teaser: "Banners, rivals, a champion to be crowned",
    colour: "#d49060",
    sparks: [
      "win the silver ribbon",
      "outsmart the prince's rival",
      "discover the cheating champion",
    ],
  },
  {
    key: "hidden_garden",
    icon: "🌿",
    title: "The Hidden Garden",
    teaser: "Locked gates, talking flowers, a forgotten queen",
    colour: "#7da870",
    sparks: [
      "find the silver key in the rosebush",
      "speak to the white owl",
      "wake the sleeping garden",
    ],
  },
  {
    key: "winter_ball",
    icon: "❄️",
    title: "The Winter Ball",
    teaser: "Snow, glittering gowns, a midnight enchantment",
    colour: "#9ab8d9",
    sparks: [
      "skate across the frozen lake",
      "break the ice queen's spell",
      "find the matching glass slipper",
    ],
  },
  {
    key: "dragons_promise",
    icon: "🐉",
    title: "The Dragon's Promise",
    teaser: "An old oath, gentle dragons, a kingdom in need",
    colour: "#c47090",
    sparks: [
      "befriend the smallest dragon",
      "fly above the clouds",
      "rescue the hidden egg",
    ],
  },
];

const MOODS = [
  { key: "cosy",         icon: "🎀", label: "Cosy & Sweet",      desc: "warm, gentle, full of feelings" },
  { key: "mysterious",   icon: "🌙", label: "Mysterious & Romantic", desc: "secrets, moonlight, slow reveals" },
  { key: "adventurous",  icon: "⚔️", label: "Brave & Adventurous", desc: "quests, risks, big choices" },
  { key: "dreamy",       icon: "✨", label: "Dreamy & Magical",   desc: "wonder, sparkle, soft enchantment" },
];

function ThemeCard({ theme, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active
          ? `linear-gradient(160deg, ${theme.colour}33, ${theme.colour}11)`
          : "rgba(255,255,255,0.03)",
        border: `2px solid ${active ? theme.colour + "aa" : "rgba(212,165,120,0.15)"}`,
        borderRadius: 18,
        padding: "18px 16px",
        cursor: "pointer",
        textAlign: "left",
        fontFamily: "'Quicksand', sans-serif",
        color: "#e8d0b8",
        transition: "all 0.18s",
        boxShadow: active ? `0 0 24px ${theme.colour}22` : "none",
        display: "flex", flexDirection: "column", gap: 6,
        minHeight: 140,
      }}
    >
      <div style={{ fontSize: 36 }}>{theme.icon}</div>
      <div style={{
        fontFamily: "'Playfair Display', serif",
        fontSize: 17, color: theme.colour,
        letterSpacing: 0.5, fontWeight: 600,
      }}>
        {theme.title}
      </div>
      <div style={{
        fontSize: 12, color: "rgba(232,208,180,0.7)",
        fontStyle: "italic", lineHeight: 1.4,
      }}>
        {theme.teaser}
      </div>
    </button>
  );
}

function MoodCard({ mood, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? "rgba(232,200,152,0.15)" : "rgba(255,255,255,0.03)",
        border: `1.5px solid ${active ? "rgba(232,200,152,0.6)" : "rgba(212,165,120,0.15)"}`,
        borderRadius: 14,
        padding: "12px 14px",
        cursor: "pointer",
        textAlign: "left",
        fontFamily: "'Quicksand', sans-serif",
        color: "#e8d0b8",
        transition: "all 0.15s",
        display: "flex", alignItems: "center", gap: 10,
        flex: "1 1 220px",
      }}
    >
      <div style={{ fontSize: 24 }}>{mood.icon}</div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, color: active ? "#e8c898" : "rgba(232,208,180,0.85)" }}>
          {mood.label}
        </div>
        <div style={{ fontSize: 11, color: "rgba(212,165,120,0.55)", fontStyle: "italic" }}>
          {mood.desc}
        </div>
      </div>
    </button>
  );
}

/**
 * Story Planner phase.
 * Props:
 *   onBack()                    — back to character creator
 *   onDone({ theme, mood, wish }) — proceed to playing
 */
export default function StoryPlanner({ onBack, onDone }) {
  const [theme, setTheme] = useState(null);    // theme key string
  const [mood, setMood] = useState(null);
  const [wish, setWish] = useState("");

  const themeObj = THEMES.find((t) => t.key === theme);

  const surpriseMe = () => {
    const t = THEMES[Math.floor(Math.random() * THEMES.length)];
    const m = MOODS[Math.floor(Math.random() * MOODS.length)];
    const spark = t.sparks[Math.floor(Math.random() * t.sparks.length)];
    setTheme(t.key);
    setMood(m.key);
    setWish(spark);
  };

  const handleSparkClick = (s) => setWish(s);

  const isReady = !!theme && !!mood;

  const handleStart = () => {
    if (!isReady) return;
    onDone({
      theme: theme || "custom",
      mood: mood,
      wish: wish.trim(),
    });
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #0a0420 0%, #180c38 40%, #0e0620 100%)",
      padding: "30px 20px 50px",
      display: "flex", flexDirection: "column", alignItems: "center",
      gap: 24, fontFamily: "'Quicksand', sans-serif",
      color: "#e8d0b8",
      position: "relative",
    }}>
      {/* Background sparkles */}
      {["✦","✧","★","✦","✧"].map((s, i) => (
        <div key={i} style={{
          position: "absolute",
          left: `${10 + i * 18}%`,
          top: `${15 + (i % 3) * 24}%`,
          fontSize: 14 + (i % 3) * 4,
          color: `rgba(212,165,120,${0.06 + (i % 3) * 0.04})`,
          animation: `sparkle-float ${2.5 + i * 0.5}s ease-in-out ${i * 0.35}s infinite`,
          pointerEvents: "none",
          userSelect: "none",
        }}>{s}</div>
      ))}

      {/* Title */}
      <div style={{ textAlign: "center", zIndex: 1 }}>
        <div style={{
          fontSize: 11, letterSpacing: 6,
          color: "rgba(212,165,120,0.5)", marginBottom: 4,
        }}>STEP 2 OF 2</div>
        <h2 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 32, color: "#e8c898",
          letterSpacing: 2, margin: 0,
          textShadow: "0 0 30px rgba(232,200,152,0.2)",
        }}>
          Pick a Story
        </h2>
        <div style={{
          fontSize: 12, color: "rgba(212,165,120,0.45)",
          marginTop: 6, fontStyle: "italic",
        }}>
          Tap a card you like — or roll the dice!
        </div>
      </div>

      {/* Surprise me button */}
      <button
        onClick={surpriseMe}
        style={{
          background: "linear-gradient(135deg, rgba(232,200,152,0.18), rgba(232,120,144,0.15))",
          border: "1.5px solid rgba(232,200,152,0.5)",
          color: "#e8c898",
          padding: "8px 22px",
          fontSize: 13, fontWeight: 700, letterSpacing: 1,
          fontFamily: "'Quicksand', sans-serif",
          cursor: "pointer",
          borderRadius: 22,
          display: "flex", alignItems: "center", gap: 8,
          zIndex: 1,
        }}
      >
        🎲 Surprise me!
      </button>

      {/* Theme selection */}
      <div style={{ width: "100%", maxWidth: 720, zIndex: 1 }}>
        <div style={{
          fontSize: 10, letterSpacing: 3, fontWeight: 700,
          color: "rgba(212,165,120,0.5)", textTransform: "uppercase",
          marginBottom: 10, textAlign: "center",
        }}>
          ✦ Choose a Theme ✦
        </div>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: 10,
        }}>
          {THEMES.map((t) => (
            <ThemeCard
              key={t.key}
              theme={t}
              active={theme === t.key}
              onClick={() => setTheme(t.key)}
            />
          ))}
        </div>
      </div>

      {/* Mood selection */}
      <div style={{ width: "100%", maxWidth: 720, zIndex: 1 }}>
        <div style={{
          fontSize: 10, letterSpacing: 3, fontWeight: 700,
          color: "rgba(212,165,120,0.5)", textTransform: "uppercase",
          marginBottom: 10, textAlign: "center",
        }}>
          ✦ How Should It Feel? ✦
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {MOODS.map((m) => (
            <MoodCard
              key={m.key}
              mood={m}
              active={mood === m.key}
              onClick={() => setMood(m.key)}
            />
          ))}
        </div>
      </div>

      {/* Wish field */}
      <div style={{ width: "100%", maxWidth: 720, zIndex: 1 }}>
        <div style={{
          fontSize: 10, letterSpacing: 3, fontWeight: 700,
          color: "rgba(212,165,120,0.5)", textTransform: "uppercase",
          marginBottom: 10, textAlign: "center",
        }}>
          ✦ Your Big Wish ✦ <span style={{ color: "rgba(212,165,120,0.3)", textTransform: "none", letterSpacing: 1, fontWeight: 500 }}>(optional)</span>
        </div>

        <div style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(212,165,120,0.2)",
          borderRadius: 18, padding: "14px 18px",
        }}>
          <input
            className="story-input"
            placeholder={
              themeObj
                ? `e.g. ${themeObj.sparks[0]}…`
                : "what's the most exciting thing that should happen?"
            }
            value={wish}
            onChange={(e) => setWish(e.target.value)}
          />

          {themeObj && (
            <div style={{
              marginTop: 10,
              display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center",
            }}>
              <span style={{
                fontSize: 10, letterSpacing: 1, color: "rgba(212,165,120,0.4)",
                fontWeight: 600,
              }}>
                Need ideas?
              </span>
              {themeObj.sparks.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSparkClick(s)}
                  style={{
                    background: wish === s ? `${themeObj.colour}33` : "rgba(212,165,120,0.08)",
                    border: `1px solid ${wish === s ? themeObj.colour + "88" : "rgba(212,165,120,0.2)"}`,
                    color: wish === s ? themeObj.colour : "rgba(232,208,180,0.75)",
                    borderRadius: 14, padding: "4px 11px",
                    fontSize: 11, fontWeight: 600,
                    fontFamily: "'Quicksand', sans-serif",
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div style={{ display: "flex", gap: 14, marginTop: 8, zIndex: 1 }}>
        <button
          onClick={onBack}
          style={{
            background: "transparent",
            border: "1px solid rgba(212,165,120,0.25)",
            color: "rgba(212,165,120,0.55)",
            padding: "12px 22px",
            fontSize: 13, fontWeight: 600,
            fontFamily: "'Quicksand', sans-serif",
            cursor: "pointer",
            borderRadius: 22,
          }}
        >
          ← Back
        </button>

        <button
          onClick={handleStart}
          disabled={!isReady}
          style={{
            background: isReady
              ? "linear-gradient(135deg, rgba(232,200,152,0.22), rgba(212,165,120,0.28))"
              : "rgba(255,255,255,0.04)",
            border: `2px solid ${isReady ? "rgba(212,165,120,0.55)" : "rgba(212,165,120,0.12)"}`,
            color: isReady ? "#e8c898" : "rgba(212,165,120,0.3)",
            padding: "14px 36px",
            fontSize: 15, fontWeight: 700, letterSpacing: 2,
            fontFamily: "'Playfair Display', serif",
            cursor: isReady ? "pointer" : "default",
            borderRadius: 26,
            transition: "all 0.2s",
            boxShadow: isReady ? "0 0 30px rgba(212,165,120,0.18)" : "none",
          }}
        >
          Begin the Story ✦
        </button>
      </div>

      {!isReady && (
        <div style={{
          fontSize: 12, color: "rgba(212,165,120,0.3)",
          fontStyle: "italic", marginTop: -4,
        }}>
          Pick a theme and a mood to continue
        </div>
      )}
    </div>
  );
}

/** Helpers other modules might want — exported for use in oracleSystem */
export const STORY_THEMES = THEMES;
export const STORY_MOODS = MOODS;

export function describeTheme(themeKey) {
  const t = THEMES.find((x) => x.key === themeKey);
  return t ? `${t.title} — ${t.teaser}` : "An unwritten story";
}

export function describeMood(moodKey) {
  const m = MOODS.find((x) => x.key === moodKey);
  return m ? `${m.label} (${m.desc})` : "Open mood";
}
