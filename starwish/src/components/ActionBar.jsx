export default function ActionBar({ input, onInputChange, onAction, busy, err }) {
  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onAction(input);
    }
  };

  return (
    <div style={{
      padding: "10px 20px 14px",
      borderTop: "1px solid rgba(212,165,120,0.1)",
    }}>
      {/* Error message */}
      {err && (
        <div style={{
          fontSize: 11, color: "#e87090",
          fontFamily: "'Quicksand', sans-serif",
          marginBottom: 6, fontStyle: "italic",
        }}>
          ✦ {err}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
        <input
          className="story-input"
          placeholder={busy ? "The story unfolds…" : "What do you do?"}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKey}
          disabled={busy}
          autoFocus
        />
        <button
          onClick={() => onAction(input)}
          disabled={busy || !input.trim()}
          style={{
            background: busy ? "rgba(212,165,120,0.08)" : "rgba(212,165,120,0.18)",
            border: "1.5px solid rgba(212,165,120,0.4)",
            color: busy ? "rgba(212,165,120,0.35)" : "#d4a578",
            padding: "8px 20px",
            fontSize: 13, fontWeight: 700,
            fontFamily: "'Quicksand', sans-serif",
            cursor: busy ? "default" : "pointer",
            borderRadius: 20,
            whiteSpace: "nowrap",
            transition: "background 0.2s, color 0.2s",
            letterSpacing: 1,
          }}
        >
          {busy ? "✦ …" : "Continue ✦"}
        </button>
      </div>
    </div>
  );
}
