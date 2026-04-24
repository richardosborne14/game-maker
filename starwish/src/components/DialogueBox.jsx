import { useState, useEffect, useRef } from "react";

const EVENT_ACCENT = {
  normal:           "rgba(212,165,120,0.4)",
  heart_moment:     "#e87090",
  bond_moment:      "#c878a8",
  courage_moment:   "#f0b840",
  complication:     "#8898e8",
  chapter_transition: "#d4a8e8",
  ending:           "#f0d080",
};

const EVENT_ICON = {
  heart_moment:     "💖",
  bond_moment:      "🌸",
  courage_moment:   "✨",
  complication:     "🌙",
  chapter_transition: "📖",
  ending:           "⭐",
};

export default function DialogueBox({
  log, busy, sugs, onSugClick,
  world, logEndRef, compact,
}) {
  const [revealedId, setRevealedId]     = useState(null);
  const [revealedText, setRevealedText] = useState("");
  const timerRef = useRef(null);

  // Word-by-word reveal for the latest entry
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
      if (i < words.length) timerRef.current = setTimeout(tick, 30);
    };
    timerRef.current = setTimeout(tick, 30);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [log]); // eslint-disable-line react-hooks/exhaustive-deps

  const entries = compact ? log.slice(-1) : log;

  return (
    <div style={{
      ...(compact ? {} : { flex: 1, overflowY: "auto" }),
      padding: "0 0 6px",
      display: "flex", flexDirection: "column", gap: 16,
    }}>
      {entries.map((entry, idx) => {
        const isLast = compact ? true : idx === log.length - 1;
        const narrative = isLast ? revealedText : entry.narrative;
        const accent = EVENT_ACCENT[entry.event] || EVENT_ACCENT.normal;
        const icon = EVENT_ICON[entry.event] || null;

        // Determine speaker name for the VN-style name tag
        const speakerRole = entry.speaker;
        let speakerName = null;
        if (speakerRole && world) {
          const char = speakerRole === "protagonist" ? world.protagonist
            : speakerRole === "loveInterest" ? world.loveInterest
            : world.bestFriend;
          speakerName = char?.name || null;
        }

        return (
          <div
            key={entry.id}
            className={isLast ? "petal-in" : ""}
            style={{
              borderLeft: `2px solid ${accent}`,
              paddingLeft: 14,
            }}
          >
            {/* Speaker name tag (VN style) */}
            {speakerName && isLast && (
              <div style={{
                display: "inline-block",
                background: "rgba(212,165,120,0.12)",
                border: `1px solid ${accent}`,
                borderRadius: "0 8px 8px 0",
                padding: "2px 12px",
                marginBottom: 6,
                fontFamily: "'Playfair Display', serif",
                fontSize: 13, fontWeight: 700,
                color: accent,
                letterSpacing: 1,
              }}>
                {speakerName}
              </div>
            )}

            {/* Event icon badge */}
            {icon && isLast && (
              <span style={{
                fontSize: 14, marginRight: 6, verticalAlign: "middle",
              }}>
                {icon}
              </span>
            )}

            {/* Narrative text */}
            <div style={{
              fontSize: 15, lineHeight: 1.75,
              color: "rgba(232,208,180,0.9)",
              fontFamily: "'Quicksand', sans-serif",
              fontWeight: 500,
            }}>
              {narrative}
              {isLast && busy && (
                <span className="cursor-blink" style={{
                  marginLeft: 2, color: "rgba(212,165,120,0.6)", fontSize: 14,
                }}>
                  ▌
                </span>
              )}
            </div>

            {/* Suggested actions — only on latest, when not busy */}
            {isLast && sugs?.length > 0 && !busy && (
              <div style={{
                display: "flex", flexWrap: "wrap",
                gap: 8, marginTop: 14,
              }}>
                {sugs.map((s, i) => (
                  <button
                    key={i}
                    className="choice-btn"
                    onClick={() => onSugClick && onSugClick(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Empty state */}
      {busy && log.length === 0 && (
        <div style={{
          color: "rgba(212,165,120,0.3)",
          fontFamily: "'Quicksand', sans-serif",
          fontSize: 13, fontStyle: "italic",
          display: "flex", gap: 6, alignItems: "center",
        }}>
          <span style={{ animation: "sparkle-float 1.4s ease-in-out infinite" }}>✦</span>
          The story is weaving itself…
          <span style={{ animation: "sparkle-float 1.4s ease-in-out 0.4s infinite" }}>✦</span>
        </div>
      )}

      <div ref={logEndRef} />
    </div>
  );
}
