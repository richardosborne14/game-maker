import { WOUND_COLORS, WOUND_LABELS } from "../state/baseWorld";

const NOISE_CONFIG = {
  silent:   { min: 0,  max: 3,  color: "#2a5a20", label: "SILENT"   },
  audible:  { min: 4,  max: 5,  color: "#c8a030", label: "AUDIBLE"  },
  loud:     { min: 6,  max: 7,  color: "#c85020", label: "LOUD"     },
  critical: { min: 8,  max: 10, color: "#c43030", label: "CRITICAL" },
};

function noiseInfo(level) {
  for (const cfg of Object.values(NOISE_CONFIG)) {
    if (level >= cfg.min && level <= cfg.max) return cfg;
  }
  return NOISE_CONFIG.silent;
}

const LOC_STATUS_ICON = {
  cleared: "✓",
  looted: "◆",
  active_threat: "⚠",
  unknown: "?",
};
const LOC_STATUS_COLOR = {
  cleared: "#3a6a30",
  looted: "#8a6820",
  active_threat: "#c8a030",
  unknown: "#3a3020",
};

export default function Sidebar({ world, onLocationClick }) {
  const hp = world.character.hp ?? world.character.health ?? 0;
  const hpm = world.character.maxHp ?? world.character.maxHealth ?? 100;
  const sta = world.character.stamina ?? 100;
  const hpRatio = hp / hpm;
  const hpCol = hpRatio > 0.6 ? "#3d8a35" : hpRatio > 0.3 ? "#c8a030" : "#c43030";
  const stCol = sta > 50 ? "#3a6abd" : "#c46030";
  const isDanger = hpRatio < 0.3;

  const noise = world.noiseLevel ?? 0;
  const ni = noiseInfo(noise);
  const wounds = world.character.wounds ?? [];
  const visited = (world.visitedLocations ?? []).slice(-6);

  return (
    <div
      className={isDanger ? "sidebar-danger" : ""}
      style={{
        width: 190, borderRight: "1px solid #18150a",
        padding: 12, display: "flex", flexDirection: "column",
        gap: 12, background: "rgba(7,7,5,0.88)", flexShrink: 0,
        overflowY: "auto",
      }}
    >
      {/* Survivor name */}
      <div>
        <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 4 }}>
          SURVIVOR
        </div>
        <div style={{ fontSize: 20, fontWeight: 600, color: "#c8a030", letterSpacing: 2 }}>
          {world.character.name}
        </div>
      </div>

      {/* Vitals */}
      <div>
        <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 6 }}>
          VITALS
        </div>
        {[["HP", hp, hpm, hpCol], ["STA", sta, 100, stCol]].map(([lbl, val, max, col]) => (
          <div key={lbl} style={{ marginBottom: 8 }}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              fontSize: 12, color: "#5a4a20", marginBottom: 3,
            }}>
              <span>{lbl}</span>
              <span style={{ fontFamily: "'Share Tech Mono', monospace", color: col }}>
                {val}/{max}
              </span>
            </div>
            <div style={{ background: "#14120a", height: 5 }}>
              <div style={{
                width: `${Math.max(0, Math.min(100, (val / max) * 100))}%`,
                height: "100%", background: col,
                transition: "width 0.6s ease-out",
              }} />
            </div>
          </div>
        ))}
      </div>

      {/* Noise meter */}
      <div>
        <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 6 }}>
          NOISE
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 6, marginBottom: 4,
        }}>
          <div style={{ flex: 1, background: "#14120a", height: 6, position: "relative" }}>
            <div
              className={ni.label === "CRITICAL" ? "noise-critical" : ""}
              style={{
                width: `${(noise / 10) * 100}%`,
                height: "100%", background: ni.color,
                transition: "width 0.4s ease-out, background 0.3s",
              }}
            />
          </div>
          <span style={{
            fontSize: 10, fontFamily: "'Share Tech Mono', monospace",
            color: ni.color, letterSpacing: 1, minWidth: 16, textAlign: "right",
          }}>
            {noise}
          </span>
        </div>
        <div style={{ fontSize: 10, letterSpacing: 2, color: ni.color }}>{ni.label}</div>
      </div>

      {/* Wounds */}
      <div>
        <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 6 }}>
          WOUNDS
        </div>
        {wounds.length === 0 ? (
          <div style={{ fontSize: 11, color: "#2a4a20", fontFamily: "'Share Tech Mono', monospace", letterSpacing: 1 }}>
            NO WOUNDS
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {wounds.map((w, i) => (
              <span
                key={i}
                className={w.type === "bite" || w.type === "infected_bite" ? "wound-bite" : ""}
                style={{
                  fontSize: 10, letterSpacing: 1,
                  color: "#070705",
                  background: WOUND_COLORS[w.type] || "#5a5a5a",
                  padding: "2px 6px",
                  fontFamily: "'Share Tech Mono', monospace",
                }}
              >
                {WOUND_LABELS[w.type] || w.type.toUpperCase()}
                {w.severity > 1 ? ` ×${w.severity}` : ""}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Resources */}
      <div>
        <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 6 }}>
          RESOURCES
        </div>
        {[
          ["🍞", "FOOD", world.resources.food],
          ["💧", "WATER", world.resources.water],
          ["💊", "MEDS", world.resources.meds],
          ["⛽", "FUEL", world.resources.fuel],
        ].map(([icon, lbl, val]) => (
          <div key={lbl} style={{
            display: "flex", justifyContent: "space-between",
            fontSize: 13, color: "#5a4a20",
            borderBottom: "1px solid #12100a", padding: "3px 0",
          }}>
            <span>{icon} {lbl}</span>
            <span style={{
              fontFamily: "'Share Tech Mono', monospace",
              color: val > 0 ? "#b89840" : "#2a2010",
            }}>
              {val}
            </span>
          </div>
        ))}
      </div>

      {/* Inventory */}
      <div>
        <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 6 }}>
          INVENTORY
        </div>
        {world.inventory.length > 0 ? (
          world.inventory.map((item, i) => (
            <div key={i} style={{
              fontSize: 12, color: "#7a6428", padding: "2px 0",
              borderBottom: "1px solid #12100a",
              fontFamily: "'Share Tech Mono', monospace", lineHeight: 1.5,
            }}>
              · {item}
            </div>
          ))
        ) : (
          <div style={{ fontSize: 12, color: "#2a2010", fontFamily: "'Share Tech Mono', monospace" }}>
            empty
          </div>
        )}
      </div>

      {/* Threats */}
      {world.threats?.length > 0 && (
        <div>
          <div style={{ fontSize: 10, letterSpacing: 3, color: "#c43030", marginBottom: 4 }}>
            ⚠ THREATS
          </div>
          {world.threats.map((t, i) => (
            <div key={i} style={{
              fontSize: 11, color: "#c43030", padding: "2px 0",
              fontFamily: "'Share Tech Mono', monospace", lineHeight: 1.5,
            }}>
              {t}
            </div>
          ))}
        </div>
      )}

      {/* Visited locations */}
      {visited.length > 0 && (
        <div>
          <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 6 }}>
            LOCATIONS
          </div>
          {visited.map((loc, i) => (
            <div
              key={i}
              onClick={() => onLocationClick && onLocationClick(loc.name)}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                fontSize: 11, color: "#5a4a20",
                borderBottom: "1px solid #12100a", padding: "3px 0",
                cursor: onLocationClick ? "pointer" : "default",
              }}
            >
              <span style={{ color: LOC_STATUS_COLOR[loc.status] || "#3a3020", fontSize: 12 }}>
                {LOC_STATUS_ICON[loc.status] || "?"}
              </span>
              <span style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: 10, overflow: "hidden", textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}>
                {loc.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Mission */}
      <div style={{ marginTop: "auto" }}>
        <div style={{ fontSize: 10, letterSpacing: 3, color: "#2e2610", marginBottom: 4 }}>
          MISSION
        </div>
        <div style={{ fontSize: 12, color: "#5a4a28", lineHeight: 1.5, fontStyle: "italic" }}>
          {world.sessionGoal}
        </div>
      </div>
    </div>
  );
}
