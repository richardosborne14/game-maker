export default function SeedModal({ seedText, onChange, onLoad, onClose, phase }) {
  const handleCopy = () => navigator.clipboard?.writeText(seedText);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.88)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 200,
    }}>
      <div style={{
        background: "#0a0907", border: "1px solid #2a2010",
        padding: 24, width: 520, maxWidth: "92vw",
      }}>
        <div style={{
          fontSize: 18, fontWeight: 700, letterSpacing: 4,
          color: "#c8a030", marginBottom: 12,
          fontFamily: "'Barlow Condensed', sans-serif",
        }}>
          ⬡ WORLD SEED
        </div>
        <div style={{
          fontSize: 11, color: "#4a3e20", marginBottom: 10,
          fontFamily: "'Share Tech Mono', monospace",
        }}>
          COPY TO SAVE · PASTE TO RESUME
        </div>

        <textarea
          style={{
            width: "100%", height: 200,
            background: "#070705", border: "1px solid #1a1608",
            color: "#7a6830", padding: 10, fontSize: 11,
            fontFamily: "'Share Tech Mono', monospace",
            resize: "vertical", boxSizing: "border-box", outline: "none",
          }}
          value={seedText}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste saved seed JSON here..."
        />

        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {seedText && phase === "playing" && (
            <button
              style={{
                background: "#c8a030", color: "#070705", border: "none",
                padding: "8px 20px", fontSize: 13, fontWeight: 700,
                letterSpacing: 2, cursor: "pointer",
                fontFamily: "'Barlow Condensed', sans-serif",
              }}
              onClick={handleCopy}
            >
              COPY
            </button>
          )}
          {seedText && (
            <button
              style={{
                background: "#c8a030", color: "#070705", border: "none",
                padding: "8px 20px", fontSize: 13, fontWeight: 700,
                letterSpacing: 2, cursor: "pointer",
                fontFamily: "'Barlow Condensed', sans-serif",
              }}
              onClick={onLoad}
            >
              LOAD
            </button>
          )}
          <button
            style={{
              background: "transparent", color: "#8a7030",
              border: "1px solid #3a2e10",
              padding: "8px 20px", fontSize: 13, fontWeight: 700,
              letterSpacing: 2, cursor: "pointer",
              fontFamily: "'Barlow Condensed', sans-serif",
            }}
            onClick={onClose}
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
