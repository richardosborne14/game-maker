import { useState } from "react";

const BTN = (bg = "#c8a030", color = "#070705", border = "none") => ({
  background: bg, color, border,
  padding: "8px 20px", fontSize: 13, fontWeight: 700, letterSpacing: 2,
  cursor: "pointer", fontFamily: "'Barlow Condensed', sans-serif",
  textTransform: "uppercase",
});

export default function SetupScreen({ onStart, onResume }) {
  const [charName, setCharName] = useState("");
  const [goalText, setGoalText] = useState("");

  const handleStart = () => {
    if (!charName.trim()) return;
    onStart(charName.trim(), goalText.trim() || "survive and scavenge for supplies");
  };

  return (
    <div style={{
      background: "#070705", color: "#b89840", minHeight: "100vh",
      fontFamily: "'Barlow Condensed', sans-serif",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: 32, gap: 28, position: "relative", overflow: "hidden",
    }}>
      {/* CRT power-on static flash */}
      <div className="static-overlay" />
      {/* Global scanlines */}
      <div className="crt-scanlines" />
      {/* Radial amber glow */}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 50% 40%, rgba(200,160,48,0.04) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      {/* Title */}
      <div className="title-flicker" style={{ textAlign: "center", zIndex: 1 }}>
        <div style={{
          fontSize: 80, fontWeight: 700, letterSpacing: 10,
          color: "#c8a030", textShadow: "0 0 60px rgba(200,160,48,0.3)",
          lineHeight: 0.9, fontFamily: "'Barlow Condensed', sans-serif",
        }}>
          DEAD<br />ZONE
        </div>
        <div style={{ fontSize: 12, letterSpacing: 6, color: "#4a3e18", marginTop: 14 }}>
          DORDOGNE VALLEY · 2031 · ORACLE SYSTEM
        </div>
      </div>

      {/* Inputs */}
      <div style={{ display: "flex", flexDirection: "column", gap: 18, width: 320, zIndex: 1 }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 4, color: "#3a2e10", marginBottom: 8 }}>
            SURVIVOR NAME
          </div>
          <input
            style={{
              background: "transparent", border: "none",
              borderBottom: "1px solid #3a2e10", color: "#c8a030",
              padding: "6px 0", fontSize: 18, fontFamily: "'Share Tech Mono', monospace",
              outline: "none", width: "100%", letterSpacing: 2,
            }}
            placeholder="Who are you?"
            value={charName}
            onChange={(e) => setCharName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleStart()}
            autoFocus
          />
        </div>

        <div>
          <div style={{ fontSize: 10, letterSpacing: 4, color: "#3a2e10", marginBottom: 8 }}>
            SESSION OBJECTIVE <span style={{ color: "#2a2008" }}>(optional)</span>
          </div>
          <input
            style={{
              background: "transparent", border: "none",
              borderBottom: "1px solid #2a2008", color: "#8a7030",
              padding: "6px 0", fontSize: 15, fontFamily: "'Share Tech Mono', monospace",
              outline: "none", width: "100%", letterSpacing: 1,
            }}
            placeholder="e.g. find antibiotics for the camp"
            value={goalText}
            onChange={(e) => setGoalText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleStart()}
          />
        </div>

        <button
          style={{
            ...BTN(), padding: "14px 0", fontSize: 15, letterSpacing: 6,
            opacity: charName.trim() ? 1 : 0.4,
          }}
          onClick={handleStart}
          disabled={!charName.trim()}
        >
          BEGIN TRANSMISSION
        </button>

        <button
          style={{ ...BTN("transparent", "#5a4a20", "1px solid #2a2008"), fontSize: 12, letterSpacing: 3 }}
          onClick={onResume}
        >
          ↺ RESUME SAVED WORLD
        </button>
      </div>

      <div style={{
        fontSize: 11, letterSpacing: 2, color: "#3a2e10",
        textAlign: "center", maxWidth: 360, lineHeight: 1.8, zIndex: 1,
      }}>
        30-MIN SURVIVAL · DORDOGNE VALLEY · GATHER RESOURCES · DODGE THE INFECTED
      </div>
    </div>
  );
}
