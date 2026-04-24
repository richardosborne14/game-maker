import { useState } from "react";
import { makeNewCharacter, buildPortraitPrompt, saveCharacter } from "../state/characterLibrary";
import { generatePortrait } from "../api/imageGen";

const HAIR_COLOURS  = ["black","brown","auburn","blonde","red","silver","white","lavender","rose gold","midnight blue"];
const HAIR_STYLES   = ["long wavy","long straight","short pixie","braided","curly","half-up","twin braids","bun"];
const EYE_COLOURS   = ["brown","hazel","blue","green","grey","violet","amber","gold"];
const SKIN_TONES    = ["fair","light","medium","tan","brown","deep brown","dark"];
const OUTFITS_HERO  = ["silk ballgown","riding dress","scholar's robes","forest wanderer's coat","cotton sundress","velvet cape","lace blouse and skirt"];
const OUTFITS_LI    = ["silver royal coat","knight's uniform","poet's shirt","embroidered waistcoat","casual noble's attire","traveller's cloak"];
const OUTFITS_BF    = ["adventurer's vest","floral dress","baker's apron and skirt","merchant's tunic","colourful embroidered blouse","practical trousers and jacket"];
const PERSONALITIES = ["kind","fierce","clever","dreamy","gentle","mischievous","bold","thoughtful","witty","warm"];

const LI_HAIR_COLOURS  = ["silver","platinum","black","white","golden","dark blue"];
const LI_HAIR_STYLES   = ["neatly swept","slightly dishevelled","short and tousled","long and straight"];
const PRINCE_DEFAULTS  = { hairColor: "silver", hairStyle: "neatly swept", eyeColor: "grey", skinTone: "light", outfit: "silver royal coat", personality: "gentle" };

function Pill({ label, active, onClick }) {
  return (
    <button
      className={`tag-pill${active ? " active" : ""}`}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{
        fontSize: 10, letterSpacing: 3, fontWeight: 700,
        color: "rgba(212,165,120,0.45)", textTransform: "uppercase",
        marginBottom: 8,
      }}>{title}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {children}
      </div>
    </div>
  );
}

function NameInput({ value, onChange, placeholder }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{
        fontSize: 10, letterSpacing: 3, fontWeight: 700,
        color: "rgba(212,165,120,0.45)", textTransform: "uppercase",
        marginBottom: 8,
      }}>Name</div>
      <input
        className="story-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ fontSize: 17 }}
      />
    </div>
  );
}

function PortraitPreview({ portraitUrl, loading, roleColour, roleIcon, name }) {
  return (
    <div style={{
      width: 120, height: 160,
      border: `1.5px solid ${loading ? "rgba(212,165,120,0.2)" : portraitUrl ? roleColour + "88" : "rgba(212,165,120,0.15)"}`,
      borderRadius: 16,
      display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", gap: 8,
      background: "rgba(255,255,255,0.04)",
      flexShrink: 0,
      overflow: "hidden",
      transition: "border-color 0.3s",
      position: "relative",
    }}>
      {loading && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 24, animation: "heartbeat 1.2s ease-in-out infinite" }}>{roleIcon}</div>
          <div style={{ fontSize: 10, color: "rgba(212,165,120,0.4)", letterSpacing: 2 }}>Drawing…</div>
        </div>
      )}
      {portraitUrl && !loading && (
        <img src={portraitUrl} alt={name} style={{ width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom center" }} />
      )}
      {!portraitUrl && !loading && (
        <>
          <div style={{ fontSize: 36 }}>{roleIcon}</div>
          <div style={{ fontSize: 10, color: "rgba(212,165,120,0.3)", textAlign: "center", letterSpacing: 1 }}>
            {name || "No portrait yet"}
          </div>
        </>
      )}
    </div>
  );
}

/** Single-character editor panel */
function CharacterEditor({ char, onChange, title, roleIcon, roleColour, outfits, hairColours, hairStyles, isLoveInterest }) {
  const [generating, setGenerating] = useState(false);
  const [genErr, setGenErr] = useState(null);

  const set = (field, value) => onChange({ ...char, [field]: value });
  const setApp = (field, value) => onChange({ ...char, appearance: { ...char.appearance, [field]: value } });

  const handleGenerate = async () => {
    setGenerating(true);
    setGenErr(null);
    try {
      const prompt = buildPortraitPrompt(char);
      const url = await generatePortrait(prompt, char.seed);
      if (url) {
        const updated = { ...char, portraitUrl: url };
        onChange(updated);
        saveCharacter(updated);
      } else {
        setGenErr("Portrait generation failed — try again or skip for now.");
      }
    } catch (e) {
      setGenErr(e.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerateSeed = () => {
    onChange({ ...char, seed: Math.floor(Math.random() * 2147483647), portraitUrl: null });
  };

  return (
    <div style={{
      background: "rgba(255,255,255,0.04)",
      border: `1px solid ${roleColour}33`,
      borderRadius: 18,
      padding: "20px 20px 16px",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10, marginBottom: 20,
      }}>
        <span style={{ fontSize: 22 }}>{roleIcon}</span>
        <div>
          <div style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 16, color: roleColour, letterSpacing: 1,
          }}>{title}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
        {/* Portrait preview column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
          <PortraitPreview
            portraitUrl={char.portraitUrl}
            loading={generating}
            roleColour={roleColour}
            roleIcon={roleIcon}
            name={char.name}
          />
          <button
            onClick={handleGenerate}
            disabled={generating || !char.name.trim()}
            style={{
              background: generating ? "rgba(212,165,120,0.05)" : `${roleColour}22`,
              border: `1px solid ${roleColour}55`,
              color: generating ? `${roleColour}55` : roleColour,
              borderRadius: 12, padding: "5px 10px",
              fontSize: 11, fontWeight: 700,
              fontFamily: "'Quicksand', sans-serif",
              cursor: generating || !char.name.trim() ? "default" : "pointer",
              width: 120,
            }}
          >
            {generating ? "Drawing…" : char.portraitUrl ? "Redraw ✦" : "Draw portrait ✦"}
          </button>
          {char.portraitUrl && (
            <button
              onClick={handleRegenerateSeed}
              style={{
                background: "transparent",
                border: "none",
                color: "rgba(212,165,120,0.3)",
                fontSize: 10, cursor: "pointer",
                fontFamily: "'Quicksand', sans-serif",
              }}
            >
              new style seed
            </button>
          )}
          {genErr && (
            <div style={{ fontSize: 10, color: "#e87090", textAlign: "center", maxWidth: 120 }}>
              {genErr}
            </div>
          )}
        </div>

        {/* Options column */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <NameInput
            value={char.name}
            onChange={(v) => set("name", v)}
            placeholder={isLoveInterest ? "e.g. Prince Aldric" : title === "Your Best Friend" ? "e.g. Lyra" : "e.g. Rowan"}
          />

          <Section title="Hair Colour">
            {hairColours.map((c) => (
              <Pill key={c} label={c} active={char.appearance.hairColor === c} onClick={() => setApp("hairColor", c)} />
            ))}
          </Section>

          <Section title="Hair Style">
            {hairStyles.map((s) => (
              <Pill key={s} label={s} active={char.appearance.hairStyle === s} onClick={() => setApp("hairStyle", s)} />
            ))}
          </Section>

          {!isLoveInterest && (
            <>
              <Section title="Eye Colour">
                {EYE_COLOURS.map((c) => (
                  <Pill key={c} label={c} active={char.appearance.eyeColor === c} onClick={() => setApp("eyeColor", c)} />
                ))}
              </Section>
              <Section title="Skin Tone">
                {SKIN_TONES.map((t) => (
                  <Pill key={t} label={t} active={char.appearance.skinTone === t} onClick={() => setApp("skinTone", t)} />
                ))}
              </Section>
            </>
          )}

          <Section title="Outfit">
            {outfits.map((o) => (
              <Pill key={o} label={o} active={char.outfit === o} onClick={() => set("outfit", o)} />
            ))}
          </Section>

          <Section title="Personality">
            {PERSONALITIES.map((p) => (
              <Pill key={p} label={p} active={char.personality === p} onClick={() => set("personality", p)} />
            ))}
          </Section>
        </div>
      </div>
    </div>
  );
}

/**
 * Full 3-character creator wizard.
 * Props: protagonist, loveInterest, bestFriend (character objects)
 *        onChange(role, newChar), onDone()
 */
export default function CharacterCreator({ protagonist, loveInterest, bestFriend, onChange, onDone }) {
  const [tab, setTab] = useState("protagonist"); // "protagonist"|"loveInterest"|"bestFriend"
  const [goal, setGoal] = useState("");

  const tabs = [
    { key: "protagonist", label: "Your Heroine", icon: "✨", colour: "#d4a578" },
    { key: "loveInterest", label: "The Prince",   icon: "🌙", colour: "#8898e8" },
    { key: "bestFriend",   label: "Best Friend",  icon: "🌸", colour: "#c878a8" },
  ];

  const currentChar =
    tab === "protagonist" ? protagonist :
    tab === "loveInterest" ? loveInterest :
    bestFriend;

  const handleChange = (updated) => onChange(tab, updated);

  const isReady = protagonist?.name?.trim() && loveInterest?.name?.trim() && bestFriend?.name?.trim();

  const handleStart = () => {
    if (!isReady) return;
    onDone(goal.trim() || "experience the magic of the Starwish Festival");
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #0e0620 0%, #1a0e38 50%, #120820 100%)",
      padding: "30px 20px 40px",
      display: "flex", flexDirection: "column", alignItems: "center",
      fontFamily: "'Quicksand', sans-serif",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 30 }}>
        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 34, fontWeight: 700, letterSpacing: 3,
          background: "linear-gradient(135deg, #e8c898, #d4a578, #c87898)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          marginBottom: 8,
        }}>
          ✨ Build Your Story
        </div>
        <div style={{ fontSize: 14, color: "rgba(212,165,120,0.45)", fontStyle: "italic" }}>
          Create your characters, then let the stars write the rest
        </div>
      </div>

      {/* Tab switcher */}
      <div style={{
        display: "flex", gap: 8, marginBottom: 24,
        background: "rgba(255,255,255,0.04)",
        padding: "6px 8px", borderRadius: 20,
        border: "1px solid rgba(212,165,120,0.12)",
      }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              background: tab === t.key ? `${t.colour}22` : "transparent",
              border: tab === t.key ? `1px solid ${t.colour}55` : "1px solid transparent",
              color: tab === t.key ? t.colour : "rgba(212,165,120,0.4)",
              padding: "8px 18px", borderRadius: 14,
              fontSize: 13, fontWeight: 700,
              fontFamily: "'Quicksand', sans-serif",
              cursor: "pointer",
              transition: "all 0.15s",
              display: "flex", alignItems: "center", gap: 6,
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Character editor */}
      <div style={{ width: "100%", maxWidth: 720 }}>
        {tab === "protagonist" && (
          <CharacterEditor
            char={currentChar}
            onChange={handleChange}
            title="Your Heroine"
            roleIcon="✨"
            roleColour="#d4a578"
            outfits={OUTFITS_HERO}
            hairColours={HAIR_COLOURS}
            hairStyles={HAIR_STYLES}
          />
        )}
        {tab === "loveInterest" && (
          <CharacterEditor
            char={currentChar}
            onChange={handleChange}
            title="The Silver Prince"
            roleIcon="🌙"
            roleColour="#8898e8"
            outfits={OUTFITS_LI}
            hairColours={LI_HAIR_COLOURS}
            hairStyles={LI_HAIR_STYLES}
            isLoveInterest
          />
        )}
        {tab === "bestFriend" && (
          <CharacterEditor
            char={currentChar}
            onChange={handleChange}
            title="Your Best Friend"
            roleIcon="🌸"
            roleColour="#c878a8"
            outfits={OUTFITS_BF}
            hairColours={HAIR_COLOURS}
            hairStyles={HAIR_STYLES}
          />
        )}
      </div>

      {/* Wish / goal */}
      <div style={{ width: "100%", maxWidth: 720, marginTop: 22 }}>
        <div style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(212,165,120,0.12)",
          borderRadius: 18, padding: "16px 20px",
        }}>
          <div style={{
            fontSize: 10, letterSpacing: 3, fontWeight: 700,
            color: "rgba(212,165,120,0.45)", textTransform: "uppercase",
            marginBottom: 10,
          }}>
            Your Starwish <span style={{ color: "rgba(212,165,120,0.25)" }}>(optional)</span>
          </div>
          <input
            className="story-input"
            placeholder="e.g. dance at the moonlit festival, uncover the prince's secret…"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
        </div>
      </div>

      {/* Character readiness indicators */}
      <div style={{ display: "flex", gap: 14, marginTop: 20, flexWrap: "wrap", justifyContent: "center" }}>
        {tabs.map((t) => {
          const ch = t.key === "protagonist" ? protagonist : t.key === "loveInterest" ? loveInterest : bestFriend;
          const ready = !!ch?.name?.trim();
          return (
            <div key={t.key} style={{
              display: "flex", alignItems: "center", gap: 6, fontSize: 12,
              color: ready ? t.colour : "rgba(212,165,120,0.25)",
              fontWeight: 600,
            }}>
              <span>{t.icon}</span>
              <span>{ch?.name || t.label}</span>
              {ready && <span style={{ fontSize: 14 }}>✓</span>}
            </div>
          );
        })}
      </div>

      {/* Begin button */}
      <button
        onClick={handleStart}
        disabled={!isReady}
        style={{
          marginTop: 28,
          background: isReady
            ? "linear-gradient(135deg, rgba(232,200,152,0.18), rgba(212,165,120,0.22))"
            : "rgba(255,255,255,0.04)",
          border: `2px solid ${isReady ? "rgba(212,165,120,0.55)" : "rgba(212,165,120,0.12)"}`,
          color: isReady ? "#e8c898" : "rgba(212,165,120,0.3)",
          padding: "16px 48px",
          fontSize: 16, fontWeight: 700, letterSpacing: 2,
          fontFamily: "'Playfair Display', serif",
          cursor: isReady ? "pointer" : "default",
          borderRadius: 28,
          transition: "all 0.2s",
          boxShadow: isReady ? "0 0 30px rgba(212,165,120,0.12)" : "none",
        }}
      >
        Begin the Story ✦
      </button>

      {!isReady && (
        <div style={{ marginTop: 10, fontSize: 12, color: "rgba(212,165,120,0.3)", fontStyle: "italic" }}>
          Name all three characters to begin
        </div>
      )}
    </div>
  );
}
