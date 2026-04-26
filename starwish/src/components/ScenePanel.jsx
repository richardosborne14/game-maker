import { useState, useEffect, useRef } from "react";
import { generateSceneImage } from "../api/imageGen";
import CharacterPortrait from "./CharacterPortrait";
import { portraitForPose } from "../state/characterLibrary";

export default function ScenePanel({ imagePrompt, imageSeed, world, onImageReady }) {
  const [displayImg, setDisplayImg]   = useState(null);
  const [loading, setLoading]         = useState(false);
  const [imgOpacity, setImgOpacity]   = useState(1);
  const prevPromptRef = useRef(null);

  useEffect(() => {
    if (!imagePrompt || imagePrompt === prevPromptRef.current) return;
    prevPromptRef.current = imagePrompt;

    setImgOpacity(0);
    setLoading(true);

    generateSceneImage(imagePrompt, imageSeed).then((url) => {
      if (url) {
        setDisplayImg(url);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            setImgOpacity(1);
            onImageReady?.();
          })
        );
      } else {
        setImgOpacity(1);
        onImageReady?.();
      }
      setLoading(false);
    });
  }, [imagePrompt]); // eslint-disable-line react-hooks/exhaustive-deps

  const present = world?.presentCharacters ?? [];
  const speaker = world?.speaker ?? null;
  const poses = world?.poses ?? {};

  const positions = present.length === 1
    ? ["center"]
    : present.length === 2
    ? ["left", "right"]
    : ["left", "center", "right"];

  const getChar = (role) => {
    if (role === "protagonist") return world?.protagonist;
    if (role === "loveInterest") return world?.loveInterest;
    if (role === "bestFriend") return world?.bestFriend;
    return null;
  };

  return (
    <div style={{ position: "absolute", inset: 0, background: "#120826", overflow: "hidden" }}>

      {/* Background scene image */}
      {displayImg && (
        <img
          src={displayImg}
          className="scene-img"
          style={{
            position: "absolute", inset: 0,
            opacity: imgOpacity,
            transition: "opacity 0.8s ease",
          }}
          alt=""
        />
      )}

      {/* Loading shimmer */}
      {loading && !displayImg && (
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          gap: 8,
        }}>
          {["✦","✧","✦","✧","✦"].map((c, i) => (
            <span key={i} style={{
              color: "rgba(212,165,120,0.25)",
              fontSize: 20,
              animation: `sparkle-float 1.8s ease-in-out ${i * 0.22}s infinite`,
            }}>
              {c}
            </span>
          ))}
        </div>
      )}

      {/* Bottom gradient fade */}
      <div className="scene-bottom-fade" />

      {/* Character portraits — visual novel style */}
      {present.length > 0 && (
        <div style={{
          position: "absolute",
          bottom: 0, left: 0, right: 0,
          height: "75%",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          pointerEvents: "none",
          gap: 0,
          padding: "0 40px",
        }}>
          {present.map((role, idx) => {
            const baseChar = getChar(role);
            if (!baseChar) return null;

            // Swap portraitUrl based on the character's current pose for this turn.
            const pose = poses[role] || "neutral";
            const url = portraitForPose(baseChar, pose);
            const charForRender = url ? { ...baseChar, portraitUrl: url } : baseChar;

            const isActive = speaker === role;
            const pos = positions[idx];

            const translateX = pos === "left" ? "-18%" : pos === "right" ? "18%" : "0%";
            const translateY = isActive ? "0px" : "14px";
            const opacity = isActive || speaker === null ? 1 : 0.55;
            const scale = isActive ? 1 : 0.96;

            return (
              <CharacterPortrait
                key={role}
                char={charForRender}
                isActive={isActive}
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: pos === "left" ? "5%" : pos === "right" ? "auto" : "50%",
                  right: pos === "right" ? "5%" : "auto",
                  transform: pos === "center"
                    ? `translateX(-50%) translateY(${translateY}) scale(${scale})`
                    : `translateX(${translateX}) translateY(${translateY}) scale(${scale})`,
                  opacity,
                  transition: "opacity 0.4s ease, transform 0.4s ease",
                  height: "70%",
                  maxWidth: "28%",
                  zIndex: isActive ? 3 : 2,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
