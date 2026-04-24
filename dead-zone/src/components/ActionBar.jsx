// Suggestions have moved to NarrativeLog (displayed below each Oracle response)
export default function ActionBar({ input, onInputChange, onAction, busy, err }) {
  return (
    <div style={{
      borderTop: "1px solid #18150a", padding: "10px 16px",
      background: "rgba(7,7,5,0.92)", flexShrink: 0, zIndex: 2,
    }}>
      {/* Error */}
      {err && (
        <div style={{
          color: "#c43030", fontSize: 12,
          fontFamily: "'Share Tech Mono', monospace",
          marginBottom: 8, wordBreak: "break-all",
        }}>
          ⚡ {err}
        </div>
      )}

      {/* Input row */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ color: "#3a3018", fontFamily: "'Share Tech Mono', monospace", fontSize: 16 }}>
          ›
        </span>
        <input
          style={{
            flex: 1, background: "transparent", border: "none",
            borderBottom: "1px solid #2a2010", color: "#c8a030",
            fontSize: 14, padding: "6px 0", outline: "none",
            fontFamily: "'Share Tech Mono', monospace",
          }}
          placeholder="Type any action..."
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onAction(input)}
          disabled={busy}
        />
        <button
          disabled={busy || !input.trim()}
          onClick={() => onAction(input)}
          style={{
            background: busy || !input.trim() ? "#14120a" : "#c8a030",
            color: busy || !input.trim() ? "#3a3018" : "#070705",
            padding: "7px 18px", border: "none",
            cursor: busy || !input.trim() ? "default" : "pointer",
            fontSize: 13, fontWeight: 700, letterSpacing: 2,
            fontFamily: "'Barlow Condensed', sans-serif",
            minWidth: 110, transition: "background 0.15s, color 0.15s",
          }}
        >
          {busy ? "TRANSMITTING..." : "EXECUTE"}
        </button>
      </div>
    </div>
  );
}
