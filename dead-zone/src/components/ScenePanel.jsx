import { useState, useEffect, useRef } from "react";
import { generateSceneImage } from "../api/imageGen";

export default function ScenePanel({ imagePrompt, imageSeed, onImageReady }) {
  const [displayImg, setDisplayImg]   = useState(null);
  const [loading, setLoading]         = useState(false);
  const [imgOpacity, setImgOpacity]   = useState(1);
  const [history, setHistory]         = useState([]);
  const [historyIdx, setHistoryIdx]   = useState(-1);
  const prevPromptRef = useRef(null);
  const viewingHistory = historyIdx >= 0;

  useEffect(() => {
    if (!imagePrompt || imagePrompt === prevPromptRef.current) return;
    prevPromptRef.current = imagePrompt;

    // ① Fade current image to black
    setImgOpacity(0);
    setLoading(true);

    generateSceneImage(imagePrompt, imageSeed).then((url) => {
      if (url) {
        setDisplayImg(url);
        setHistory((h) => [...h.slice(-2), url]);
        setHistoryIdx(-1);
        // ② After React flushes the new src, fade in — then signal ready
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            setImgOpacity(1);
            onImageReady?.();
          })
        );
      } else {
        // No image (Gemini failed/skipped) — still unblock the story text
        setImgOpacity(1);
        onImageReady?.();
      }
      setLoading(false);
    });
  }, [imagePrompt]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeImg = viewingHistory ? history[historyIdx] : displayImg;

  return (
    // Fills the parent playing-area div entirely
    <div style={{
      position: "absolute", inset: 0,
      background: "#070705",
      overflow: "hidden",
    }}>
      {/* Scene image with opacity transition */}
      {activeImg && (
        <img
          src={activeImg}
          className="scene-img"
          style={{
            position: "absolute", inset: 0,
            opacity: viewingHistory ? 1 : imgOpacity,
            transition: "opacity 0.7s ease",
          }}
          alt=""
        />
      )}

      {/* No image yet */}
      {!activeImg && !loading && (
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#1a1408", fontFamily: "'Share Tech Mono', monospace",
          fontSize: 11, letterSpacing: 3,
        }}>
          ▓▓▓ AWAITING SIGNAL...
        </div>
      )}

      {/* Loading indicator — centred pulsing text */}
      {loading && (
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          gap: 10, pointerEvents: "none",
        }}>
          <div style={{
            display: "flex", gap: 8,
            animation: "noise-pulse 1.1s ease-in-out infinite",
          }}>
            {["▓","▓","▓","░","░"].map((c, i) => (
              <span key={i} style={{
                color: "#3a2e14",
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: 18,
                animationDelay: `${i * 0.12}s`,
              }}>{c}</span>
            ))}
          </div>
          <div style={{
            color: "#2a2010",
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: 10, letterSpacing: 4,
          }}>
            GENERATING SCENE
          </div>
        </div>
      )}

      {/* Bottom gradient so lower UI stays readable */}
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(to bottom, transparent 35%, rgba(7,7,5,0.55) 100%)",
        pointerEvents: "none",
      }} />

      {/* Vignette */}
      <div className="scene-vignette" />
      {/* Scanlines */}
      <div className="scene-scanlines" />

      {/* History nav dots */}
      {history.length > 1 && (
        <div style={{
          position: "absolute", bottom: 12, right: 14,
          display: "flex", gap: 5, alignItems: "center", zIndex: 2,
        }}>
          {history.map((_, i) => (
            <button
              key={i}
              onClick={() => setHistoryIdx(viewingHistory && historyIdx === i ? -1 : i)}
              style={{
                width: 7, height: 7, borderRadius: "50%",
                background: (viewingHistory ? historyIdx === i : i === history.length - 1)
                  ? "#c8a030" : "#1e1a0a",
                border: "none", cursor: "pointer", padding: 0,
              }}
            />
          ))}
        </div>
      )}

      {viewingHistory && (
        <div style={{
          position: "absolute", top: 8, right: 12, zIndex: 2,
          color: "#c8a030", fontFamily: "'Share Tech Mono', monospace",
          fontSize: 10, letterSpacing: 2, opacity: 0.7,
        }}>
          ◄ SCENE {historyIdx + 1}/{history.length}
        </div>
      )}
    </div>
  );
}
