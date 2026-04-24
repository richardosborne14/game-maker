export default function SeedModal({ seedText, onChange, onLoad, onClose, phase }) {
  const isPlaying = phase === "playing";

  const handleCopy = () => {
    navigator.clipboard?.writeText(seedText).catch(() => {});
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "linear-gradient(135deg, #12082a, #1a0e38)",
          border: "1px solid rgba(212,165,120,0.2)",
          borderRadius: 20,
          padding: 28,
          width: 520, maxWidth: "90vw",
          display: "flex", flexDirection: "column", gap: 16,
          boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
        }}
      >
        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 20, color: "#e8c898", letterSpacing: 1,
        }}>
          {isPlaying ? "✦ Save your story" : "✦ Resume your story"}
        </div>

        <div style={{ fontSize: 12, color: "rgba(212,165,120,0.45)", lineHeight: 1.6 }}>
          {isPlaying
            ? "Copy this story seed to save your progress. Paste it here next time to resume."
            : "Paste your story seed below to continue where you left off."}
        </div>

        <textarea
          value={seedText}
          onChange={(e) => onChange(e.target.value)}
          readOnly={isPlaying}
          rows={8}
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(212,165,120,0.2)",
            borderRadius: 10,
            color: "rgba(212,165,120,0.7)",
            padding: "10px 12px",
            fontSize: 11,
            fontFamily: "monospace",
            lineHeight: 1.5,
            resize: "vertical",
            outline: "none",
          }}
        />

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <button onClick={onClose} style={btnStyle("ghost")}>
            Close
          </button>
          {isPlaying ? (
            <button onClick={handleCopy} style={btnStyle("primary")}>
              Copy seed ✦
            </button>
          ) : (
            <button
              onClick={onLoad}
              disabled={!seedText.trim()}
              style={btnStyle("primary", !seedText.trim())}
            >
              Resume story ✦
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function btnStyle(variant, disabled = false) {
  if (variant === "primary") {
    return {
      background: disabled ? "rgba(212,165,120,0.08)" : "rgba(212,165,120,0.2)",
      border: "1.5px solid rgba(212,165,120,0.4)",
      color: disabled ? "rgba(212,165,120,0.3)" : "#d4a578",
      padding: "8px 20px", fontSize: 13, fontWeight: 700,
      fontFamily: "'Quicksand', sans-serif",
      cursor: disabled ? "default" : "pointer",
      borderRadius: 14, letterSpacing: 0.5,
    };
  }
  return {
    background: "transparent",
    border: "1px solid rgba(212,165,120,0.18)",
    color: "rgba(212,165,120,0.45)",
    padding: "8px 16px", fontSize: 13,
    fontFamily: "'Quicksand', sans-serif",
    cursor: "pointer", borderRadius: 14,
  };
}
