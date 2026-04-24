import { STAT_CONFIG } from "../state/baseWorld";

export default function Sidebar({ world }) {
  const stats = world.stats || { heart: 0, bond: 0, courage: 0, mystery: 0 };
  const p = world.protagonist;
  const li = world.loveInterest;
  const bf = world.bestFriend;

  return (
    <div style={{
      width: 200, flexShrink: 0,
      background: "linear-gradient(to right, rgba(10,5,28,0.97), rgba(10,5,28,0.88))",
      borderRight: "1px solid rgba(212,165,120,0.1)",
      padding: "16px 14px",
      display: "flex", flexDirection: "column", gap: 18,
      overflowY: "auto",
    }}>
      {/* Heroine name */}
      {p && (
        <div>
          <div style={{
            fontSize: 9, letterSpacing: 3, color: "rgba(212,165,120,0.4)",
            textTransform: "uppercase", marginBottom: 5,
          }}>Our Heroine</div>
          <div style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 18, color: "#e8c898", letterSpacing: 1,
          }}>
            {p.name}
          </div>
          <div style={{ fontSize: 11, color: "rgba(212,165,120,0.4)", marginTop: 2 }}>
            {p.personality}
          </div>
        </div>
      )}

      {/* Stats */}
      <div>
        <div style={{
          fontSize: 9, letterSpacing: 3, color: "rgba(212,165,120,0.4)",
          textTransform: "uppercase", marginBottom: 10,
        }}>Story Stats</div>
        {Object.entries(STAT_CONFIG).map(([key, cfg]) => {
          const value = stats[key] ?? 0;
          const isFull = value >= 100;
          return (
            <div key={key} style={{ marginBottom: 12 }}>
              <div style={{
                display: "flex", justifyContent: "space-between",
                marginBottom: 4, alignItems: "center",
              }}>
                <span style={{ fontSize: 13, color: "rgba(232,200,152,0.75)" }}>
                  {cfg.icon} {cfg.label}
                </span>
                <span style={{
                  fontSize: 12, fontWeight: 700,
                  color: cfg.color,
                  animation: isFull ? "stat-pulse 1.2s ease-in-out infinite" : "none",
                }}>
                  {value}
                </span>
              </div>
              <div className="stat-bar-track">
                <div
                  className="stat-bar-fill"
                  style={{
                    width: `${value}%`,
                    background: `linear-gradient(90deg, ${cfg.color}88, ${cfg.color})`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Characters present */}
      {(world.presentCharacters?.length > 0) && (
        <div>
          <div style={{
            fontSize: 9, letterSpacing: 3, color: "rgba(212,165,120,0.4)",
            textTransform: "uppercase", marginBottom: 8,
          }}>In this scene</div>
          {world.presentCharacters.map((role) => {
            const char = role === "protagonist" ? p : role === "loveInterest" ? li : bf;
            if (!char) return null;
            const isSpeaking = world.speaker === role;
            return (
              <div key={role} style={{
                display: "flex", alignItems: "center", gap: 7,
                padding: "4px 0",
                borderBottom: "1px solid rgba(212,165,120,0.08)",
              }}>
                <div style={{
                  width: 6, height: 6, borderRadius: "50%",
                  background: isSpeaking ? "#e8c050" : "rgba(212,165,120,0.25)",
                  flexShrink: 0,
                  transition: "background 0.3s",
                }} />
                <span style={{
                  fontSize: 12, fontWeight: 600,
                  color: isSpeaking ? "#e8c898" : "rgba(212,165,120,0.5)",
                }}>
                  {char.name || role}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Location */}
      {world.location && (
        <div>
          <div style={{
            fontSize: 9, letterSpacing: 3, color: "rgba(212,165,120,0.4)",
            textTransform: "uppercase", marginBottom: 5,
          }}>Location</div>
          <div style={{
            fontSize: 12, color: "rgba(232,200,152,0.55)",
            fontStyle: "italic", lineHeight: 1.5,
          }}>
            {world.location.name}
          </div>
        </div>
      )}

      {/* Session goal */}
      {world.sessionGoal && (
        <div style={{ marginTop: "auto" }}>
          <div style={{
            fontSize: 9, letterSpacing: 3, color: "rgba(212,165,120,0.4)",
            textTransform: "uppercase", marginBottom: 5,
          }}>Your wish</div>
          <div style={{
            fontSize: 12, color: "rgba(212,165,120,0.45)",
            fontStyle: "italic", lineHeight: 1.5,
          }}>
            "{world.sessionGoal}"
          </div>
        </div>
      )}
    </div>
  );
}
