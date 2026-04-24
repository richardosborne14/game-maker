import { useState, useEffect } from "react";

const TIME_ICON = {
  dawn: "🌅", morning: "☀️", midday: "🔆",
  afternoon: "🌤️", dusk: "🌆", night: "🌙",
};

const SESSION_MINUTES = 30;

export default function TopBar({ world, phase, sessionStarted, onSave, onLoad, onExit }) {
  const [secondsLeft, setSecondsLeft] = useState(SESSION_MINUTES * 60);

  useEffect(() => {
    if (!sessionStarted) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [sessionStarted]);

  const mins = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
  const secs = (secondsLeft % 60).toString().padStart(2, "0");

  const timerColor =
    secondsLeft > 600 ? "#b89840" :
    secondsLeft > 300 ? "#c8a030" :
    "#c43030";

  const timerPulse = secondsLeft <= 120 && sessionStarted;

  const hp = world.character.hp ?? world.character.health ?? 0;
  const hpm = world.character.maxHp ?? world.character.maxHealth ?? 100;
  const hpRatio = hp / hpm;
  const hpCol = hpRatio > 0.6 ? "#3d8a35" : hpRatio > 0.3 ? "#c8a030" : "#c43030";

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "7px 16px", borderBottom: "1px solid #18150a",
      background: "#090806", flexShrink: 0, zIndex: 1, position: "relative",
    }}>
      <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: 6, color: "#c8a030" }}>
        DEAD ZONE
      </div>

      <div style={{
        display: "flex", gap: 14, alignItems: "center",
        fontFamily: "'Share Tech Mono', monospace", fontSize: 12,
      }}>
        <span style={{ color: "#6a5820" }}>
          {TIME_ICON[world.timeOfDay] || "?"} {(world.timeOfDay || "").toUpperCase()}
        </span>
        <span style={{ color: "#3a3018" }}>T:{world.turn}</span>
        <span style={{ color: hpCol }}>HP:{hp}</span>
        {world.threats?.length > 0 && (
          <span style={{ color: "#c43030" }}>
            ⚠ {world.threats.length} THREAT{world.threats.length > 1 ? "S" : ""}
          </span>
        )}
        {sessionStarted && (
          <span style={{
            color: timerColor,
            opacity: timerPulse ? undefined : 1,
            animation: timerPulse ? "noise-pulse 0.7s ease-in-out infinite" : "none",
          }}>
            ⏱ {mins}:{secs}
          </span>
        )}
      </div>

      <div style={{ display: "flex", gap: 6 }}>
        {[
          ["SAVE", onSave],
          ["LOAD", onLoad],
          ["EXIT", onExit],
        ].map(([lbl, fn]) => (
          <button
            key={lbl}
            style={{
              background: "transparent", border: "1px solid #2a2010",
              color: "#6a5820", padding: "4px 10px", fontSize: 11,
              letterSpacing: 2, cursor: "pointer",
              fontFamily: "'Barlow Condensed', sans-serif",
            }}
            onClick={fn}
          >
            {lbl}
          </button>
        ))}
      </div>
    </div>
  );
}
