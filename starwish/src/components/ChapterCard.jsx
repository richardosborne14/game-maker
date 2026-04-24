import { useEffect, useState } from "react";
import { CHAPTER_TITLES, CHAPTER_SUBTITLES } from "../state/baseWorld";

/**
 * Full-screen chapter transition card.
 * Auto-dismisses after 2.5 seconds.
 */
export default function ChapterCard({ chapter, onDismiss }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 600);
    }, 2500);
    return () => clearTimeout(t);
  }, [onDismiss]);

  const title = CHAPTER_TITLES[chapter] || "";
  const subtitle = CHAPTER_SUBTITLES[chapter] || "";

  // Colour theme per chapter
  const themes = {
    1: { from: "#1a0838", to: "#2a1250", accent: "#d4a8e8", star: "✦" },
    2: { from: "#1a0820", to: "#2e1030", accent: "#e87898", star: "♡" },
    3: { from: "#0e0a28", to: "#1a1040", accent: "#8898e8", star: "⚡" },
    4: { from: "#100818", to: "#201028", accent: "#f0d080", star: "★" },
  };
  const theme = themes[chapter] || themes[1];

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 90,
      display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", gap: 20,
      background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
      opacity: visible ? 1 : 0,
      transition: "opacity 0.6s ease",
    }}>
      {/* Sparkle ring */}
      <div style={{ fontSize: 32, letterSpacing: 20, color: `${theme.accent}55` }}>
        {theme.star} {theme.star} {theme.star}
      </div>

      {/* Chapter label */}
      <div className="chapter-reveal" style={{
        fontFamily: "'Quicksand', sans-serif",
        fontSize: 13, letterSpacing: 6, fontWeight: 700,
        color: `${theme.accent}99`,
        textTransform: "uppercase",
      }}>
        Chapter {chapter}
      </div>

      {/* Chapter title */}
      <div className="chapter-reveal" style={{
        fontFamily: "'Playfair Display', serif",
        fontSize: 56, fontWeight: 700,
        color: theme.accent,
        letterSpacing: 3,
        textShadow: `0 0 40px ${theme.accent}55`,
        animationDelay: "0.15s",
      }}>
        {title}
      </div>

      {/* Subtitle */}
      <div className="chapter-reveal" style={{
        fontFamily: "'Playfair Display', serif",
        fontStyle: "italic",
        fontSize: 18, color: `${theme.accent}88`,
        animationDelay: "0.3s",
      }}>
        {subtitle}
      </div>

      {/* Divider line */}
      <div style={{
        width: 80, height: 1,
        background: `linear-gradient(90deg, transparent, ${theme.accent}60, transparent)`,
        marginTop: 8,
      }} />

      {/* Hint to continue */}
      <div style={{
        fontSize: 11, letterSpacing: 3,
        color: `${theme.accent}44`,
        fontFamily: "'Quicksand', sans-serif",
        marginTop: 8,
      }}>
        The story continues…
      </div>
    </div>
  );
}
