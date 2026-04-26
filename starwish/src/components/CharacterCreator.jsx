import { useState } from "react";
import { makeNewCharacter, buildPortraitPrompt, saveCharacter } from "../state/characterLibrary";
import { generatePortrait } from "../api/imageGen";

const HAIR_COLOURS  = ["black","brown","auburn","blonde","red","silver","white","lavender","rose gold","midnight blue","mint green","strawberry pink"];
const HAIR_STYLES   = ["long wavy","long straight","short pixie","braided","curly","half-up","twin braids","bun","ponytail","fishtail braid","space buns"];
const EYE_COLOURS   = ["brown","hazel","blue","green","grey","violet","amber","gold","aquamarine","emerald"];
const SKIN_TONES    = ["fair","light","medium","tan","brown","deep brown","dark","warm beige","olive","golden"];
const OUTFITS_HERO  = ["silk ballgown","riding dress","scholar's robes","forest wanderer's coat","cotton sundress","velvet cape","lace blouse and skirt","starlight gown","peasant skirt and blouse","embroidered tunic"];
const OUTFITS_LI    = ["silver royal coat","knight's uniform","poet's shirt","embroidered waistcoat","casual noble's attire","traveller's cloak","ceremonial robes","simple linen shirt"];
const OUTFITS_BF    = ["adventurer's vest","floral dress","baker's apron and skirt","merchant's tunic","colourful embroidered blouse","practical trousers and jacket","painter's smock","stable hand's outfit"];
const PERSONALITIES = ["kind","fierce","clever","dreamy","gentle","mischievous","bold","thoughtful","witty","warm","shy","cheeky","brave","curious"];

const ACCESSORY_SUGGESTIONS = [
  "silver tiara","moonstone necklace","star-shaped earrings","velvet ribbon","flower crown",
  "embroidered satchel","tiny silver bell","golden bracelet","feather hairpin","locket on a chain",
  "tortoiseshell glasses","silk scarf","leather book strap",
];

const LI_HAIR_COLOURS  = ["silver","platinum","black","white","golden","dark blue","midnight","ash brown"];
const LI_HAIR_STYLES   = ["neatly swept","slightly dishevelled","short and tousled","long and straight","a single braid"];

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

function Section({ title, children, hint }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{
        fontSize: 10, letterSpacing: 3, fontWeight: 700,
        color: "rgba(212,165,120,0.45)", textTransform: "uppercase",
        marginBottom: 8,
        display: "flex", alignItems: "baseline", gap: 8,
      }}>
        <span>{title}</span>
        {hint && (
          <span style={{
            fontSize: 9, letterSpacing: 1, color: "rgba(212,165,120,0.3)",
            textTransform: "none", fontWeight: 500, fontStyle: "italic",
          }}>{hint}</span>
        )}
      </div>
      {children}
    </div>
  );
}

/** A row of pills + a small "or describe your own" text input that overrides the selection when typed in. */
function PillRowWithCustom({ options, value, onChange, customPlaceholder }) {
  const isCustom = !options.includes(value);
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
        {options.map((o) => (
          <Pill key={o} label={o} active={!isCustom && value === o} onClick={() => onChange(o)} />
        ))}
      </div>
      <input
        className="story-input"
        style={{
          fontSize: 13,
          opacity: isCustom ? 1 : 0.6,
          borderBottom: isCustom
            ? "1.5px solid rgba(212,165,120,0.7)"
            : "1px solid rgba(212,165,120,0.2)",
        }}
        placeholder={customPlaceholder || "or describe your own…"}
        value={isCustom ? value : ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </>
  );
}

/** Multi-select chip cloud with custom add. */
function AccessoryPicker({ values, onChange }) {
  const [draft, setDraft] = useState("");

  const has = (a) => values.includes(a);
  const toggle = (a) => {
    if (has(a)) onChange(values.filter((v) => v !== a));
    else onChange([...values, a]);
  };
  const remove = (a) => onChange(values.filter((v) => v !== a));
  const addDraft = () => {
    const v = draft.trim();
    if (!v) return;
    if (!values.includes(v)) onChange([...values, v]);
    setDraft("");
  };

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
        {ACCESSORY_SUGGESTIONS.map((a) => (
          <Pill key={a} label={a} active={has(a)} onClick={() => toggle(a)} />
        ))}
      </div>

      {values.length > 0 && (
        <div style={{
          display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8,
          padding: "6px 10px",
          background: "rgba(212,165,120,0.06)",
          borderRadius: 12,
          fontSize: 11, color: "rgba(232,208,180,0.9)",
        }}>
          <span style={{
            fontSize: 9, letterSpacing: 2, color: "rgba(212,165,120,0.5)",
            fontWeight: 700, marginRight: 4, alignSelf: "center",
          }}>WEARING</span>
          {values.map((v) => (
            <span key={v} style={{
              background: "rgba(232,200,152,0.18)",
              border: "1px solid rgba(212,165,120,0.4)",
              borderRadius: 12, padding: "2px 8px",
              display: "inline-flex", gap: 5, alignItems: "center",
              fontSize: 11,
            }}>
              {v}
              <button
                onClick={() => remove(v)}
                style={{
                  background: "transparent", border: "none",
                  color: "rgba(212,165,120,0.7)", cursor: "pointer",
                  fontSize: 13, padding: 0, lineHeight: 1,
                }}
              >×</button>
            </span>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 6 }}>
        <input
          className="story-input"
          style={{ fontSize: 13 }}
          placeholder="add your own (e.g. tiny silver fox-shaped pin)"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addDraft(); } }}
        />
        <button
          onClick={addDraft}
          disabled={!draft.trim()}
          style={{
            background: draft.trim() ? "rgba(212,165,120,0.18)" : "rgba(255,255,255,0.04)",
            border: "1px solid rgba(212,165,120,0.3)",
            color: draft.trim() ? "#d4a578" : "rgba(212,165,120,0.3)",
            borderRadius: 14, padding: "4px 12px",
            fontSize: 12, fontWeight: 700,
            fontFamily: "'Quicksand', sans-serif",
            cursor: draft.trim() ? "pointer" : "default",
          }}
        >+ add</button>
      </div>
    </div>
  );
}

function NameInput({ value, onChange, placeholder }) {
  return (
    <Section title="Name">
      <input
        className="story-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ fontSize: 17 }}
      />
    </Section>
  );
}

function NotesField({ label, value, onChange, placeholder, hint }) {
  return (
    <Section title={label} hint={hint}>
      <input
        className="story-input"
        placeholder={placeholder}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        style={{ fontSize: 14 }}
      />
    </Section>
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
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column", gap: 6,
        }}>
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
          <div style={{ fontSize: 10, color: "rgba(212,165,120,0.3)", textAlign: "center", letterSpacing: 1, padding: "0 8px" }}>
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
        // Store as both legacy portraitUrl AND poses.neutral for compatibility
        const updated = {
          ...char,
          portraitUrl: url,
          portraits: { ...(char.portraits || {}), neutral: url },
        };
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
    onChange({
      ...char,
      seed: Math.floor(Math.random() * 2147483647),
      portraitUrl: null,
      portraits: {},
    });
  };

  const placeholderName = isLoveInterest
    ? "e.g. Prince Aldric"
    : title === "Your Best Friend"
      ? "e.g. Lyra"
      : "e.g. Rowan";

  return (
    <div style={{
      background: "rgba(255,255,255,0.04)",
      border: `1px solid ${roleColour}33`,
      borderRadius: 18,
      padding: "20px 20px 16px",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10, marginBottom: 18,
      }}>
        <span style={{ fontSize: 22 }}>{roleIcon}</span>
        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 16, color: roleColour, letterSpacing: 1,
        }}>{title}</div>
      </div>

      <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
        {/* Portrait preview column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
          <PortraitPreview
            portraitUrl={char.portraits?.neutral || char.portraitUrl}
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
            {generating ? "Drawing…" : (char.portraits?.neutral || char.portraitUrl) ? "Redraw ✦" : "Draw portrait ✦"}
          </button>
          {(char.portraits?.neutral || char.portraitUrl) && (
            <button
              onClick={handleRegenerateSeed}
              style={{
                background: "transparent", border: "none",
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
        <div style={{ flex: 1, minWidth: 280 }}>
          <NameInput
            value={char.name}
            onChange={(v) => set("name", v)}
            placeholder={placeholderName}
          />

          <Section title="Hair Colour">
            <PillRowWithCustom
              options={hairColours}
              value={char.appearance.hairColor}
              onChange={(v) => setApp("hairColor", v)}
              customPlaceholder="or describe your own colour"
            />
          </Section>

          <Section title="Hair Style">
            <PillRowWithCustom
              options={hairStyles}
              value={char.appearance.hairStyle}
              onChange={(v) => setApp("hairStyle", v)}
              customPlaceholder="or describe your own style"
            />
          </Section>

          {!isLoveInterest && (
            <>
              <Section title="Eye Colour">
                <PillRowWithCustom
                  options={EYE_COLOURS}
                  value={char.appearance.eyeColor}
                  onChange={(v) => setApp("eyeColor", v)}
                />
              </Section>
              <Section title="Skin Tone">
                <PillRowWithCustom
                  options={SKIN_TONES}
                  value={char.appearance.skinTone}
                  onChange={(v) => setApp("skinTone", v)}
                />
              </Section>
            </>
          )}

          <Section title="Outfit">
            <PillRowWithCustom
              options={outfits}
              value={char.outfit}
              onChange={(v) => set("outfit", v)}
              customPlaceholder="or describe your own outfit"
            />
          </Section>

          <NotesField
            label="Outfit Details"
            hint="extra little bits — optional"
            value={char.outfitNotes}
            onChange={(v) => set("outfitNotes", v)}
            placeholder="e.g. with embroidered stars at the hem"
          />

          <Section title="Accessories" hint="pick a few or invent your own">
            <AccessoryPicker
              values={char.appearance.accessories || []}
              onChange={(v) => setApp("accessories", v)}
            />
          </Section>

          <NotesField
            label="Looks"
            hint="freckles, dimples, scars — optional"
            value={char.appearance.appearanceNotes}
            onChange={(v) => setApp("appearanceNotes", v)}
            placeholder="e.g. freckles across her nose"
          />

          <Section title="Personality">
            <PillRowWithCustom
              options={PERSONALITIES}
              value={char.personality}
              onChange={(v) => set("personality", v)}
              customPlaceholder="or describe a personality"
            />
          </Section>

          <NotesField
            label="A Little More About Them"
            hint="quirks, hobbies, fears — optional"
            value={char.personalityNotes}
            onChange={(v) => set("personalityNotes", v)}
            placeholder="e.g. loves making up silly songs"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Full 3-character creator wizard.
 * Props: protagonist, loveInterest, bestFriend (character objects)
 *        onChange(role, newChar)
 *        onDone()  — called when all 3 named, advances to Story Planner
 */
export default function CharacterCreator({ protagonist, loveInterest, bestFriend, onChange, onDone }) {
  const [tab, setTab] = useState("protagonist");

  const tabs = [
    { key: "protagonist", label: "Your Heroine", icon: "✨", colour: "#d4a578" },
    { key: "loveInterest", label: "The Prince",   icon: "🌙", colour: "#8898e8" },
    { key: "bestFriend",   label: "Best Friend",  icon: "🌸", colour: "#c878a8" },
  ];

  const currentChar =
    tab === "protagonist" ? protagonist :
    tab === "loveInterest" ? loveInterest :
    bestFriend;

  const handleChange = (newChar) => onChange(tab, newChar);

  const isReady =
    !!protagonist?.name?.trim() &&
    !!loveInterest?.name?.trim() &&
    !!bestFriend?.name?.trim();

  const handleNext = () => {
    if (!isReady) return;
    // Hand control to App which will go to the Story Planner phase
    onDone();
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #0a0420 0%, #180c38 40%, #0e0620 100%)",
      padding: "30px 20px 50px",
      display: "flex", flexDirection: "column", alignItems: "center",
      gap: 20, fontFamily: "'Quicksand', sans-serif",
      color: "#e8d0b8",
    }}>
      {/* Title */}
      <div style={{ textAlign: "center" }}>
        <div style={{
          fontSize: 11, letterSpacing: 6,
          color: "rgba(212,165,120,0.5)", marginBottom: 4,
        }}>STEP 1 OF 2</div>
        <h2 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 32, color: "#e8c898",
          letterSpacing: 2, margin: 0,
          textShadow: "0 0 30px rgba(232,200,152,0.2)",
        }}>
          Design Your Cast
        </h2>
        <div style={{
          fontSize: 12, color: "rgba(212,165,120,0.45)",
          marginTop: 6, fontStyle: "italic",
        }}>
          Pick a tag or type your own. There's no wrong answer.
        </div>
      </div>

      {/* Character tabs */}
      <div style={{
        display: "flex", gap: 6, flexWrap: "wrap",
        justifyContent: "center",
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

      {/* Character readiness indicators */}
      <div style={{ display: "flex", gap: 14, marginTop: 12, flexWrap: "wrap", justifyContent: "center" }}>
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

      {/* Next button — goes to Story Planner */}
      <button
        onClick={handleNext}
        disabled={!isReady}
        style={{
          marginTop: 12,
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
        Next: Pick a Story ✦
      </button>

      {!isReady && (
        <div style={{ marginTop: -4, fontSize: 12, color: "rgba(212,165,120,0.3)", fontStyle: "italic" }}>
          Name all three characters to continue
        </div>
      )}
    </div>
  );
}
