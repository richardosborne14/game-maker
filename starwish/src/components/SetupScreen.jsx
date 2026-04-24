/**
 * SetupScreen — the landing page.
 * Shows the Starwish title, then lets the player:
 *   - "Create Characters" → opens CharacterCreator
 *   - "Resume Story" → opens SeedModal
 */
export default function SetupScreen({ onCreateCharacters, onResume }) {
  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #0a0420 0%, #180c38 40%, #0e0620 100%)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "40px 20px", gap: 40,
      position: "relative", overflow: "hidden",
      fontFamily: "'Quicksand', sans-serif",
    }}>
      {/* Background sparkles */}
      {["✦","✧","★","✦","✧","✦","★","✦"].map((s, i) => (
        <div key={i} style={{
          position: "absolute",
          left: `${5 + i * 13}%`,
          top: `${10 + (i % 4) * 20}%`,
          fontSize: 14 + (i % 4) * 4,
          color: `rgba(212,165,120,${0.06 + (i % 3) * 0.04})`,
          animation: `sparkle-float ${2.5 + i * 0.5}s ease-in-out ${i * 0.35}s infinite`,
          pointerEvents: "none",
          userSelect: "none",
        }}>
          {s}
        </div>
      ))}

      {/* Radial glow */}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 50% 38%, rgba(212,120,152,0.06) 0%, transparent 65%)",
        pointerEvents: "none",
      }} />

      {/* Title block */}
      <div className="title-shimmer" style={{ textAlign: "center", zIndex: 1 }}>
        <div style={{ fontSize: 13, letterSpacing: 6, color: "rgba(212,165,120,0.35)", marginBottom: 16 }}>
          ✦ ✦ ✦
        </div>
        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 80, fontWeight: 700,
          background: "linear-gradient(160deg, #e8c898 0%, #d4a578 45%, #c87898 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          lineHeight: 1,
          textShadow: "none",
          letterSpacing: 8,
        }}>
          Starwish
        </div>
        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontStyle: "italic",
          fontSize: 16, color: "rgba(212,165,120,0.45)",
          marginTop: 16, letterSpacing: 2,
        }}>
          A story of hearts, stars, and the magic between them
        </div>
      </div>

      {/* Divider */}
      <div style={{
        width: 120, height: 1,
        background: "linear-gradient(90deg, transparent, rgba(212,165,120,0.3), transparent)",
        zIndex: 1,
      }} />

      {/* Buttons */}
      <div style={{
        display: "flex", flexDirection: "column",
        gap: 14, width: 300, zIndex: 1,
      }}>
        <button
          onClick={onCreateCharacters}
          style={{
            background: "linear-gradient(135deg, rgba(232,200,152,0.15), rgba(212,165,120,0.18))",
            border: "1.5px solid rgba(212,165,120,0.45)",
            color: "#e8c898",
            padding: "16px 0", fontSize: 15, fontWeight: 700,
            fontFamily: "'Playfair Display', serif",
            cursor: "pointer", borderRadius: 24, letterSpacing: 2,
            transition: "all 0.2s",
            boxShadow: "0 0 24px rgba(212,165,120,0.08)",
          }}
          onMouseEnter={e => e.currentTarget.style.background = "linear-gradient(135deg, rgba(232,200,152,0.22), rgba(212,165,120,0.26))"}
          onMouseLeave={e => e.currentTarget.style.background = "linear-gradient(135deg, rgba(232,200,152,0.15), rgba(212,165,120,0.18))"}
        >
          ✨ Begin New Story
        </button>

        <button
          onClick={onResume}
          style={{
            background: "transparent",
            border: "1px solid rgba(212,165,120,0.2)",
            color: "rgba(212,165,120,0.5)",
            padding: "12px 0", fontSize: 13, fontWeight: 600,
            fontFamily: "'Quicksand', sans-serif",
            cursor: "pointer", borderRadius: 20, letterSpacing: 1,
            transition: "all 0.2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(212,165,120,0.4)"; e.currentTarget.style.color = "rgba(212,165,120,0.8)"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(212,165,120,0.2)"; e.currentTarget.style.color = "rgba(212,165,120,0.5)"; }}
        >
          ↺ Resume Saved Story
        </button>
      </div>

      {/* Footer tagline */}
      <div style={{
        fontSize: 11, letterSpacing: 2,
        color: "rgba(212,165,120,0.2)",
        textAlign: "center", zIndex: 1,
        fontStyle: "italic",
      }}>
        15-min story · 4 chapters · 5 possible endings
      </div>
    </div>
  );
}
