import { STAT_CONFIG } from "../state/baseWorld";

const ENDING_DATA = {
  true_love: {
    title: "True Love",
    icon: "💖",
    colour: "#e87090",
    prose: "Under a sky scattered with Starwish constellations, the prince takes your hand. 'I was afraid,' he admits, his eyes like silver moons, 'but you taught me the stars were never something to fear.' The kingdom glows around you, and for the first time, your heart feels exactly where it was always meant to be.",
    tagline: "Some wishes are answered in the language of hearts.",
  },
  bittersweet: {
    title: "A Tender Farewell",
    icon: "🌸",
    colour: "#c878a8",
    prose: "You stand together at the garden gate as dawn turns the sky to rose. Some feelings are too big for words — and perhaps that's their beauty. 'Whatever the stars bring us next,' he says quietly, 'I'm glad they brought you here first.' You carry him gently in the warmest corner of your heart.",
    tagline: "Not every beautiful story needs an ending to be complete.",
  },
  forever_friends: {
    title: "Forever Friends",
    icon: "🌟",
    colour: "#d4a8e8",
    prose: "In the end, it was never the palace that felt like magic. It was the way your best friend laughed until tears ran down her face, the way she held your hand through every moment of doubt. The court will have other festivals, other stories — but this friendship? This is the one that changes everything.",
    tagline: "The most powerful magic is knowing who truly sees you.",
  },
  her_own_path: {
    title: "Her Own Path",
    icon: "✨",
    colour: "#f0b840",
    prose: "They expected you to choose — but you chose yourself. You walk out of the Summer Court with your chin high and your heart singing a song only you know the words to. The stars above seem to rearrange themselves, forming a new constellation: yours. Some stories are about finding love. This one was about becoming it.",
    tagline: "She didn't need rescuing. She needed to remember herself.",
  },
  starwish: {
    title: "The Starwish",
    icon: "⭐",
    colour: "#f0d080",
    prose: "The ancient stardust prophecy unfurls at last. It was never about a kingdom, or a prince, or a friendship. It was about you — the girl who arrived not knowing she was already the missing piece the stars had been searching for. The Starwish Festival wasn't meant to grant wishes. It was meant to find the girl who already carried them.",
    tagline: "You were the answer to a question the stars had always known.",
  },
};

export default function EndingScreen({ world, log, endingType, onPlayAgain, onSave }) {
  const ending = ENDING_DATA[endingType] || ENDING_DATA.starwish;
  const stats = world.stats || {};

  return (
    <div style={{
      minHeight: "100vh",
      background: `radial-gradient(ellipse at 50% 30%, ${ending.colour}22 0%, #0a0518 60%)`,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "40px 20px", gap: 32,
      fontFamily: "'Quicksand', sans-serif",
      position: "relative", overflow: "hidden",
    }}>
      {/* Floating sparkles */}
      {["✦","✧","✦","★","✦","✧"].map((s, i) => (
        <div key={i} style={{
          position: "absolute",
          left: `${10 + i * 16}%`,
          top: `${8 + (i % 3) * 15}%`,
          fontSize: 18 + (i % 3) * 6,
          color: `${ending.colour}33`,
          animation: `sparkle-float ${2.2 + i * 0.4}s ease-in-out ${i * 0.3}s infinite`,
          pointerEvents: "none",
        }}>
          {s}
        </div>
      ))}

      {/* Icon */}
      <div style={{
        fontSize: 64,
        animation: "heartbeat 2s ease-in-out infinite",
      }}>
        {ending.icon}
      </div>

      {/* Ending label */}
      <div style={{
        fontSize: 11, letterSpacing: 5, fontWeight: 700,
        color: `${ending.colour}88`,
        textTransform: "uppercase",
      }}>
        Your Story Ends Here
      </div>

      {/* Ending title */}
      <div style={{
        fontFamily: "'Playfair Display', serif",
        fontSize: 48, fontWeight: 700,
        color: ending.colour,
        textAlign: "center",
        textShadow: `0 0 40px ${ending.colour}55`,
        lineHeight: 1.2,
      }}>
        {ending.title}
      </div>

      {/* Ending prose */}
      <div style={{
        maxWidth: 560,
        fontFamily: "'Playfair Display', serif",
        fontStyle: "italic",
        fontSize: 16, lineHeight: 1.85,
        color: "rgba(232,208,180,0.85)",
        textAlign: "center",
      }}>
        {ending.prose}
      </div>

      {/* Tagline */}
      <div style={{
        fontSize: 13, fontStyle: "italic",
        color: `${ending.colour}77`,
        textAlign: "center",
      }}>
        — {ending.tagline}
      </div>

      {/* Divider */}
      <div style={{
        width: 100, height: 1,
        background: `linear-gradient(90deg, transparent, ${ending.colour}50, transparent)`,
      }} />

      {/* Stats summary */}
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
        {Object.entries(STAT_CONFIG).map(([key, cfg]) => (
          <div key={key} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>{cfg.icon}</div>
            <div style={{ fontSize: 11, color: "rgba(212,165,120,0.4)", letterSpacing: 2, textTransform: "uppercase" }}>
              {cfg.label}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: cfg.color, marginTop: 2 }}>
              {stats[key] ?? 0}
            </div>
          </div>
        ))}
      </div>

      {/* Turn count */}
      <div style={{
        fontSize: 12, color: "rgba(212,165,120,0.35)", letterSpacing: 2,
      }}>
        Story completed in {world.turn || 0} turns
      </div>

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          onClick={onSave}
          style={{
            background: "rgba(255,255,255,0.06)",
            border: `1.5px solid ${ending.colour}55`,
            color: `${ending.colour}bb`,
            padding: "12px 28px",
            fontSize: 14, fontWeight: 700, letterSpacing: 1,
            fontFamily: "'Quicksand', sans-serif",
            cursor: "pointer", borderRadius: 22,
          }}
        >
          Save Story ✦
        </button>
        <button
          onClick={onPlayAgain}
          style={{
            background: `${ending.colour}22`,
            border: `1.5px solid ${ending.colour}88`,
            color: ending.colour,
            padding: "12px 28px",
            fontSize: 14, fontWeight: 700, letterSpacing: 1,
            fontFamily: "'Quicksand', sans-serif",
            cursor: "pointer", borderRadius: 22,
          }}
        >
          Begin Again ✦
        </button>
      </div>
    </div>
  );
}
