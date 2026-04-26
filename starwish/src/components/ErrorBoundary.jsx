import { Component } from "react";

/**
 * Top-level error boundary — catches render/runtime crashes and shows a
 * friendly recovery UI instead of a blank white page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(err) {
    return { hasError: true, message: err?.message || String(err) };
  }

  componentDidCatch(err, info) {
    console.error("[ErrorBoundary] Caught error:", err, info);
  }

  handleClearAndReload = () => {
    try { localStorage.removeItem("starwish_characters"); } catch { /* ignore */ }
    window.location.reload();
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const isQuota = this.state.message?.includes("QuotaExceededError") ||
                    this.state.message?.includes("quota");

    return (
      <div style={{
        minHeight: "100vh",
        background: "#0a0518",
        color: "#e8d0b8",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Quicksand', sans-serif",
        padding: 32,
        textAlign: "center",
        gap: 20,
      }}>
        <div style={{ fontSize: 48 }}>✨</div>
        <h2 style={{ color: "#d4a578", margin: 0, fontSize: 22 }}>
          Something went wrong
        </h2>
        <p style={{ color: "rgba(232,208,184,0.65)", maxWidth: 460, margin: 0, lineHeight: 1.6, fontSize: 14 }}>
          {isQuota
            ? "The browser's storage is full (portrait images from a previous session took up too much space). Clearing saved characters will fix this instantly — your story save file is unaffected."
            : "An unexpected error occurred. Reloading the page usually fixes it. If the problem persists, try clearing saved characters."}
        </p>
        <code style={{
          background: "rgba(255,255,255,0.05)",
          color: "rgba(232,208,184,0.4)",
          fontSize: 11,
          padding: "6px 14px",
          borderRadius: 6,
          maxWidth: 500,
          wordBreak: "break-all",
        }}>
          {this.state.message}
        </code>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <button onClick={this.handleReload} style={btnStyle(false)}>
            ↺ Reload
          </button>
          <button onClick={this.handleClearAndReload} style={btnStyle(true)}>
            🗑 Clear saved characters &amp; reload
          </button>
        </div>
        <p style={{ color: "rgba(232,208,184,0.3)", fontSize: 11, margin: 0 }}>
          Clearing saved characters only removes the character library — your story seed (JSON) is not affected.
        </p>
      </div>
    );
  }
}

function btnStyle(danger) {
  return {
    background: danger ? "rgba(200,80,80,0.15)" : "rgba(212,165,120,0.12)",
    border: `1px solid ${danger ? "rgba(200,80,80,0.4)" : "rgba(212,165,120,0.3)"}`,
    color: danger ? "#e89898" : "#d4a578",
    padding: "9px 22px",
    borderRadius: 10,
    cursor: "pointer",
    fontSize: 13,
    fontFamily: "'Quicksand', sans-serif",
    fontWeight: 600,
    letterSpacing: 0.4,
  };
}
