import { useState, useEffect, useRef } from "react";

const EV_COLOR = {
  normal: "#8a7a5a", threat: "#c43030", discovery: "#4a9060",
  injury: "#c46030", death: "#cc0000", success: "#5aaa40",
};
const EV_LABEL = {
  normal: "—", threat: "⚠ THREAT", discovery: "◆ FIND",
  injury: "✚ INJURY", death: "✝ DEAD", success: "★ WIN",
};

// compact=true → shows only the latest log entry (no scroll, no history)
export default function NarrativeLog({ log, busy, sugs, currentExits, onExitClick, onSugClick, logEndRef, compact }) {
  const [revealedId, setRevealedId]     = useState(null);
  const [revealedText, setRevealedText] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    if (log.length === 0) return;
    const last = log[log.length - 1];
    if (last.id === revealedId) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    setRevealedId(last.id);
    setRevealedText("");

    const words = (last.narrative || "").split(" ");
    let i = 0;

    const tick = () => {
      i++;
      setRevealedText(words.slice(0, i).join(" "));
      if (i < words.length) timerRef.current = setTimeout(tick, 28);
    };

    timerRef.current = setTimeout(tick, 28);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [log]); // eslint-disable-line react-hooks/exhaustive-deps

  // In compact mode, only show the last entry
  const entries = compact ? log.slice(-1) : log;

  return (
    <div style={{
      ...(compact ? {} : { flex: 1, overflowY: "auto" }),
      padding: "0 0 8px",
      display: "flex", flexDirection: "column", gap: 18,
    }}>
      {entries.map((entry, idx) => {
        const isLast = compact ? true : idx === log.length - 1;
        const narrative = isLast ? revealedText : entry.narrative;

        return (
          <div
            key={entry.id}
            style={{ borderLeft: `2px solid ${EV_COLOR[entry.event] || "#8a7a5a"}`, paddingLeft: 14 }}
          >
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 5 }}>
              <span style={{
                fontSize: 11, color: "#2e2610", letterSpacing: 2,
                fontFamily: "'Share Tech Mono', monospace",
              }}>
                T:{entry.turn} · {(entry.time || "").toUpperCase()}
              </span>
              <span style={{
                fontSize: 12, color: "#4a3e20", fontStyle: "italic",
                overflow: "hidden", textOverflow: "ellipsis",
                whiteSpace: "nowrap", maxWidth: 260,
              }}>
                {entry.action}
              </span>
              <span style={{
                marginLeft: "auto", fontSize: 10,
                color: EV_COLOR[entry.event], letterSpacing: 2, whiteSpace: "nowrap",
              }}>
                {EV_LABEL[entry.event] || "—"}
              </span>
            </div>

            {/* Narrative text */}
            <div style={{
              fontSize: 15, lineHeight: 1.65, color: "#b89840",
              fontFamily: "'Share Tech Mono', monospace",
            }}>
              {narrative}
              {isLast && busy && (
                <span style={{ animation: "noise-pulse 0.8s ease-in-out infinite", marginLeft: 2 }}>
                  ▌
                </span>
              )}
            </div>

            {/* Exit chips — only on last entry */}
            {isLast && currentExits?.length > 0 && !busy && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }}>
                {currentExits.map((exit, i) => (
                  <button
                    key={i}
                    className="exit-chip"
                    onClick={() => onExitClick && onExitClick(exit)}
                  >
                    → {exit}
                  </button>
                ))}
              </div>
            )}

            {/* Suggested actions — larger, below latest Oracle response */}
            {isLast && sugs?.length > 0 && !busy && (
              <div style={{
                display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16,
              }}>
                {sugs.map((s, i) => (
                  <button
                    key={i}
                    className="sug-btn"
                    onClick={() => onSugClick && onSugClick(s)}
                  >
                    [{i + 1}] {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Standalone busy cursor when log is empty */}
      {busy && log.length === 0 && (
        <div style={{ color: "#3a3018", fontFamily: "'Share Tech Mono', monospace", fontSize: 13 }}>
          ▓▓▓░░░ ORACLE PROCESSING...
        </div>
      )}

      <div ref={logEndRef} />
    </div>
  );
}
