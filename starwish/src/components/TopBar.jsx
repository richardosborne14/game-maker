import { useState, useEffect } from "react";
import { CHAPTER_TITLES } from "../state/baseWorld";

const SESSION_SECONDS = 15 * 60; // 15 minutes

const MONO = { fontFamily: "'Quicksand', sans-serif", fontSize: 12, fontWeight: 600 };

export default function TopBar({ world, sessionStarted, onSave, onLoad, onExit }) {
  const [secondsLeft, setSecondsLeft] = useState(SESSION_SECONDS);

  useEffect(() => {
    if (!sessionStarted) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [sessionStarted]);

  const mins = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
  const secs = (secondsLeft % 60).toString().padStart(2, "0");

  const timerColor =
    secondsLeft > 300 ? "rgba(212,165,120,0.7)" :
    secondsLeft > 120 ? "#e8a040" :
    "#e87090";

  const timerPulse = secondsLeft <= 120 && sessionStarted;

  const chapter = world.chapter || 1;
  const chapterTitle = CHAPTER_TITLES[chapter] || "Arrival";

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "8px 20px",
      background: "linear-gradient(to bottom, rgba(10,5,28,0.98), rgba(18,8,38,0.95))",
      borderBottom: "1px solid rgba(212,165,120,0.12)",
      flexShrink: 0, zIndex: 20, position: "relative",
    }}>
      {/* Game title */}
      <div style={{
        fontFamily: "'Playfair Display', serif",
        fontSize: 22, fontWeight: 700, letterSpacing: 2,
        background: "linear-gradient(135deg, #e8c898, #d4a578, #c87898)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        backgroundClip: "text",
      }}>
        ✨ Starwish
      </div>

      {/* Centre info */}
      <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
        {/* Chapter */}
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 9, letterSpacing: 3, color: "rgba(212,165,120,0.4)", textTransform: "uppercase" }}>
            Chapter {chapter}
          </div>
          <div style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 14, color: "rgba(232,200,152,0.85)", letterSpacing: 1,
          }}>
            {chapterTitle}
          </div>
        </div>

        {/* Turn */}
        <div style={{ ...MONO, color: "rgba(212,165,120,0.45)", letterSpacing: 1 }}>
          Turn {world.turn || 0}
        </div>

        {/* Timer */}
        {sessionStarted && (
          <div style={{
            ...MONO, color: timerColor, letterSpacing: 2,
            animation: timerPulse ? "stat-pulse 0.9s ease-in-out infinite" : "none",
          }}>
            ⏱ {mins}:{secs}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 6 }}>
        {[
          ["Save", onSave],
          ["Load", onLoad],
          ["Exit", onExit],
        ].map(([lbl, fn]) => (
          <button
            key={lbl}
            onClick={fn}
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(212,165,120,0.2)",
              color: "rgba(212,165,120,0.55)",
              padding: "4px 12px", fontSize: 12,
              fontFamily: "'Quicksand', sans-serif", fontWeight: 600,
              cursor: "pointer", borderRadius: 8,
              transition: "background 0.15s, color 0.15s",
            }}
            onMouseEnter={e => { e.target.style.background = "rgba(212,165,120,0.1)"; e.target.style.color = "#d4a578"; }}
            onMouseLeave={e => { e.target.style.background = "rgba(255,255,255,0.04)"; e.target.style.color = "rgba(212,165,120,0.55)"; }}
          >
            {lbl}
          </button>
        ))}
      </div>
    </div>
  );
}
