import { useState } from "react";

/**
 * Renders a character portrait.
 * If portraitUrl exists, shows it (with transparent/composited background).
 * Otherwise shows a decorative placeholder silhouette.
 */
export default function CharacterPortrait({ char, isActive, style = {} }) {
  const [imgError, setImgError] = useState(false);

  if (!char) return null;

  const hasPortrait = char.portraitUrl && !imgError;

  return (
    <div
      className={isActive ? "portrait-up" : ""}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        ...style,
      }}
    >
      {hasPortrait ? (
        <img
          src={char.portraitUrl}
          className="portrait-img"
          alt={char.name || "character"}
          onError={() => setImgError(true)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "bottom center",
            // Blend the portrait into the scene
            filter: isActive
              ? "drop-shadow(0 8px 24px rgba(0,0,0,0.5))"
              : "drop-shadow(0 4px 12px rgba(0,0,0,0.35)) brightness(0.8)",
          }}
        />
      ) : (
        <PlaceholderSilhouette char={char} isActive={isActive} />
      )}
    </div>
  );
}

function PlaceholderSilhouette({ char, isActive }) {
  // Colour-coded by role
  const roleColour = char.role === "loveInterest"
    ? "rgba(136,150,220,0.6)"
    : char.role === "bestFriend"
    ? "rgba(199,139,163,0.6)"
    : "rgba(212,165,120,0.6)";

  const roleIcon = char.role === "loveInterest" ? "🌙"
    : char.role === "bestFriend" ? "🌸"
    : "✨";

  return (
    <div style={{
      width: 120, height: 220,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      gap: 8,
    }}>
      {/* Oval portrait frame */}
      <div style={{
        width: 90, height: 110,
        borderRadius: "50%",
        background: `radial-gradient(ellipse at 40% 30%, ${roleColour}, rgba(0,0,0,0.3))`,
        border: `2px solid ${isActive ? roleColour : "rgba(255,255,255,0.1)"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 36,
        boxShadow: isActive ? `0 0 20px ${roleColour}` : "none",
        transition: "box-shadow 0.3s",
      }}>
        {roleIcon}
      </div>
      {/* Name tag */}
      <div style={{
        background: "rgba(10,5,28,0.85)",
        border: `1px solid ${isActive ? roleColour : "rgba(255,255,255,0.1)"}`,
        borderRadius: 12,
        padding: "3px 12px",
        fontSize: 12, fontWeight: 700,
        color: isActive ? "#e8c898" : "rgba(212,165,120,0.55)",
        fontFamily: "'Quicksand', sans-serif",
        whiteSpace: "nowrap",
        backdropFilter: "blur(4px)",
      }}>
        {char.name || (char.role === "loveInterest" ? "The Prince" : char.role === "bestFriend" ? "Your Friend" : "You")}
      </div>
    </div>
  );
}
