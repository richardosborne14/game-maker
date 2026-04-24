export default function DeathScreen({ world, log, onReset, onSave }) {
  const lastEntry = log.length > 0 ? log[log.length - 1] : null;

  return (
    <div style={{
      background: "#070705", minHeight: "100vh",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      gap: 20, fontFamily: "'Barlow Condensed', sans-serif",
      position: "relative",
    }}>
      <div className="crt-scanlines" />

      <div style={{
        fontSize: 88, fontWeight: 700, letterSpacing: 12,
        color: "#c43030", textShadow: "0 0 80px rgba(196,48,48,0.4)",
      }}>
        YOU DIED
      </div>

      <div style={{
        fontSize: 14, letterSpacing: 4, color: "#5a2020",
        fontFamily: "'Share Tech Mono', monospace",
      }}>
        {world.character.name} · TURN {world.turn} · {(world.timeOfDay || "").toUpperCase()}
      </div>

      {/* Wound summary */}
      {world.character.wounds?.length > 0 && (
        <div style={{
          fontSize: 12, color: "#4a1010", fontFamily: "'Share Tech Mono', monospace",
          letterSpacing: 2,
        }}>
          CAUSE: {world.character.wounds.map((w) => w.type.toUpperCase()).join(" + ")}
        </div>
      )}

      <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
        <button
          style={{
            background: "#c8a030", color: "#070705", border: "none",
            padding: "8px 20px", fontSize: 13, fontWeight: 700,
            letterSpacing: 2, cursor: "pointer",
            fontFamily: "'Barlow Condensed', sans-serif", textTransform: "uppercase",
          }}
          onClick={onReset}
        >
          NEW SURVIVOR
        </button>
        <button
          style={{
            background: "transparent", color: "#c8a030",
            border: "1px solid #c8a030",
            padding: "8px 20px", fontSize: 13, fontWeight: 700,
            letterSpacing: 2, cursor: "pointer",
            fontFamily: "'Barlow Condensed', sans-serif", textTransform: "uppercase",
          }}
          onClick={onSave}
        >
          SAVE WORLD
        </button>
      </div>

      {lastEntry && (
        <div style={{
          maxWidth: 480, textAlign: "center", color: "#4a3a20",
          fontSize: 13, fontFamily: "'Share Tech Mono', monospace",
          lineHeight: 1.6, padding: "0 24px", marginTop: 8,
        }}>
          {lastEntry.narrative}
        </div>
      )}
    </div>
  );
}
