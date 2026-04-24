import { useState, useRef, useEffect } from "react";

import { BASE_WORLD, mergeWorld } from "./state/baseWorld";
import { makeNewCharacter, saveCharacter } from "./state/characterLibrary";
import { buildSystem } from "./prompts/oracleSystem";
import { callOracle, buildUserMessage } from "./api/oracle";

import TopBar          from "./components/TopBar";
import ScenePanel      from "./components/ScenePanel";
import Sidebar         from "./components/Sidebar";
import DialogueBox     from "./components/DialogueBox";
import ActionBar       from "./components/ActionBar";
import SetupScreen     from "./components/SetupScreen";
import CharacterCreator from "./components/CharacterCreator";
import ChapterCard     from "./components/ChapterCard";
import EndingScreen    from "./components/EndingScreen";
import SeedModal       from "./components/SeedModal";

// ── Phase flow: "setup" → "create" → "playing" → "ending"
export default function App() {
  const [phase, setPhase]       = useState("setup");
  const [world, setWorld]       = useState(BASE_WORLD);
  const [messages, setMessages] = useState([]);
  const [log, setLog]           = useState([]);
  const [input, setInput]       = useState("");
  const [busy, setBusy]         = useState(false);
  const [sugs, setSugs]         = useState([]);
  const [err, setErr]           = useState("");

  // Image + UI state
  const [sceneImagePrompt, setSceneImagePrompt] = useState(null);
  const [imageSeed, setImageSeed]               = useState(null);
  const [imageReady, setImageReady]             = useState(false);
  const [sessionStarted, setSessionStarted]     = useState(false);

  // Chapter transition overlay
  const [showChapterCard, setShowChapterCard]   = useState(false);
  const [chapterCardNum, setChapterCardNum]     = useState(1);

  // Ending
  const [endingType, setEndingType]             = useState(null);

  // Panels
  const [sidebarOpen, setSidebarOpen]           = useState(false);
  const [historyOpen, setHistoryOpen]           = useState(false);
  const [seedOpen, setSeedOpen]                 = useState(false);
  const [seedText, setSeedText]                 = useState("");
  const [storyMin, setStoryMin]                 = useState(false);

  // Characters (managed separately so Creator can update them live)
  const [protagonist,  setProtagonist]  = useState(() => makeNewCharacter("protagonist"));
  const [loveInterest, setLoveInterest] = useState(() => makeNewCharacter("loveInterest"));
  const [bestFriend,   setBestFriend]   = useState(() => makeNewCharacter("bestFriend"));

  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log, busy]);

  // ── Oracle call ────────────────────────────────────────────────────────────
  const runOracle = async (action, curWorld, curMsgs) => {
    setBusy(true);
    setErr("");

    const systemPrompt = buildSystem(curWorld);
    const userContent  = buildUserMessage(curWorld, action);
    const allMsgs      = [...curMsgs, { role: "user", content: userContent }];

    try {
      const { parsed, rawMessage } = await callOracle(systemPrompt, allMsgs);

      const nw = mergeWorld(curWorld, parsed.updatedState);
      setWorld(nw);
      setSugs(parsed.suggestedActions || []);
      setMessages([...allMsgs, { role: "assistant", content: rawMessage }]);

      const turnNum = parsed.updatedState?.turn ?? curWorld.turn + 1;
      setLog((prev) => [
        ...prev,
        {
          id:        Date.now(),
          turn:      turnNum,
          time:      parsed.updatedState?.timeOfDay || curWorld.timeOfDay,
          action,
          narrative: parsed.narrative || "(silence…)",
          event:     parsed.eventType || "normal",
          speaker:   parsed.updatedState?.speaker ?? null,
        },
      ]);

      if (!sessionStarted) setSessionStarted(true);

      // Chapter transition
      if (parsed.eventType === "chapter_transition" && parsed.updatedState?.chapter) {
        setChapterCardNum(parsed.updatedState.chapter);
        setShowChapterCard(true);
      }

      // Story ending
      if (parsed.eventType === "ending") {
        setEndingType(parsed.endingType || "starwish");
        setPhase("ending");
      }

      // Scene image (non-blocking)
      if (parsed.imagePrompt) {
        setImageReady(false);
        setSceneImagePrompt(parsed.imagePrompt);
      }

    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleCharacterChange = (role, updated) => {
    if (role === "protagonist") setProtagonist(updated);
    else if (role === "loveInterest") setLoveInterest(updated);
    else setBestFriend(updated);
  };

  const handleCreatorDone = async (goal) => {
    // Persist chars to localStorage
    saveCharacter({ ...protagonist,  role: "protagonist" });
    saveCharacter({ ...loveInterest, role: "loveInterest" });
    saveCharacter({ ...bestFriend,   role: "bestFriend" });

    const seed = Math.floor(Math.random() * 2147483647);
    setImageSeed(seed);

    const w = {
      ...BASE_WORLD,
      protagonist:  { ...protagonist,  role: "protagonist" },
      loveInterest: { ...loveInterest, role: "loveInterest" },
      bestFriend:   { ...bestFriend,   role: "bestFriend" },
      sessionGoal: goal,
    };
    setWorld(w);
    setPhase("playing");

    // Show Chapter 1 card immediately
    setChapterCardNum(1);
    setShowChapterCard(true);

    await runOracle(
      `Begin the story. ${protagonist.name} arrives at the Summer Court for the Starwish Festival. Her wish: "${goal}"`,
      w,
      []
    );
  };

  const handleAction = async (text) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput("");
    await runOracle(t, world, messages);
  };

  const saveSeed = () => {
    const data = {
      world,
      messages,
      characters: { protagonist, loveInterest, bestFriend },
    };
    setSeedText(JSON.stringify(data, null, 2));
    setSeedOpen(true);
  };

  const loadSeed = () => {
    try {
      const d = JSON.parse(seedText);
      const w = d.world || d;
      const chars = d.characters || {};

      if (chars.protagonist)  setProtagonist(chars.protagonist);
      if (chars.loveInterest) setLoveInterest(chars.loveInterest);
      if (chars.bestFriend)   setBestFriend(chars.bestFriend);

      // Re-attach character objects into world
      const normWorld = {
        ...BASE_WORLD, ...w,
        stats: { ...BASE_WORLD.stats, ...(w.stats || {}) },
        protagonist:  chars.protagonist  || w.protagonist  || null,
        loveInterest: chars.loveInterest || w.loveInterest || null,
        bestFriend:   chars.bestFriend   || w.bestFriend   || null,
      };

      setWorld(normWorld);
      setMessages(d.messages || []);
      setLog([{
        id: Date.now(), turn: normWorld.turn,
        time: normWorld.timeOfDay,
        action: "STORY RESUMED",
        narrative: `The story continues… ${normWorld.protagonist?.name || "our heroine"} picks up where she left off.`,
        event: "normal", speaker: null,
      }]);
      setSugs([]);
      setPhase("playing");
      setSeedOpen(false);
      setSessionStarted(true);
      setErr("");
    } catch {
      setErr("Invalid story seed — please check and try again.");
    }
  };

  const reset = () => {
    setPhase("setup");
    setLog([]); setMessages([]); setSugs([]);
    setWorld(BASE_WORLD); setInput(""); setErr("");
    setSessionStarted(false); setSceneImagePrompt(null); setImageSeed(null);
    setSidebarOpen(false); setHistoryOpen(false); setImageReady(false);
    setEndingType(null); setShowChapterCard(false); setStoryMin(false);
    setProtagonist(makeNewCharacter("protagonist"));
    setLoveInterest(makeNewCharacter("loveInterest"));
    setBestFriend(makeNewCharacter("bestFriend"));
  };

  // ── Phase: setup ──────────────────────────────────────────────────────────
  if (phase === "setup") return (
    <>
      <SetupScreen
        onCreateCharacters={() => setPhase("create")}
        onResume={() => { setSeedText(""); setSeedOpen(true); }}
      />
      {seedOpen && (
        <SeedModal
          seedText={seedText} onChange={setSeedText}
          onLoad={loadSeed} onClose={() => setSeedOpen(false)}
          phase="setup"
        />
      )}
    </>
  );

  // ── Phase: create (character builder) ────────────────────────────────────
  if (phase === "create") return (
    <CharacterCreator
      protagonist={protagonist}
      loveInterest={loveInterest}
      bestFriend={bestFriend}
      onChange={handleCharacterChange}
      onDone={handleCreatorDone}
    />
  );

  // ── Phase: ending ─────────────────────────────────────────────────────────
  if (phase === "ending") return (
    <>
      <EndingScreen
        world={world}
        log={log}
        endingType={endingType}
        onPlayAgain={reset}
        onSave={saveSeed}
      />
      {seedOpen && (
        <SeedModal
          seedText={seedText} onChange={setSeedText}
          onLoad={loadSeed} onClose={() => setSeedOpen(false)}
          phase="playing"
        />
      )}
    </>
  );

  // ── Phase: playing ────────────────────────────────────────────────────────
  return (
    <div style={{
      background: "#0a0518",
      color: "#e8d0b8",
      height: "100vh",
      fontFamily: "'Quicksand', sans-serif",
      display: "flex", flexDirection: "column",
      overflow: "hidden", position: "relative",
    }}>
      {/* Chapter transition overlay */}
      {showChapterCard && (
        <ChapterCard
          chapter={chapterCardNum}
          onDismiss={() => setShowChapterCard(false)}
        />
      )}

      <TopBar
        world={world}
        sessionStarted={sessionStarted}
        onSave={saveSeed}
        onLoad={() => { setSeedText(""); setSeedOpen(true); }}
        onExit={reset}
      />

      {/* Main playing area */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden", display: "flex" }}>

        {/* ── Stats sidebar (slide-in) ── */}
        {sidebarOpen && (
          <div style={{ position: "absolute", inset: 0, zIndex: 30, display: "flex" }}>
            <Sidebar world={world} />
            <div style={{ flex: 1, cursor: "pointer" }} onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        {/* ── Full scene: image fills 100% ── */}
        <ScenePanel
          imagePrompt={sceneImagePrompt}
          imageSeed={imageSeed}
          world={world}
          onImageReady={() => setImageReady(true)}
        />

        {/* ── Full history overlay ── */}
        {historyOpen && (
          <div style={{
            position: "absolute", inset: 0, zIndex: 30,
            background: "rgba(10,5,24,0.97)",
            display: "flex", flexDirection: "column",
          }}>
            <div style={{
              padding: "12px 20px",
              borderBottom: "1px solid rgba(212,165,120,0.12)",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <span style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 16, color: "rgba(232,200,152,0.7)",
              }}>
                ✦ Story so far — {log.length} turn{log.length !== 1 ? "s" : ""}
              </span>
              <button
                onClick={() => setHistoryOpen(false)}
                style={{
                  background: "transparent",
                  border: "1px solid rgba(212,165,120,0.2)",
                  color: "rgba(212,165,120,0.5)",
                  padding: "4px 14px", fontSize: 12,
                  fontFamily: "'Quicksand', sans-serif",
                  cursor: "pointer", borderRadius: 10,
                }}
              >
                Close
              </button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px" }}>
              <DialogueBox
                log={log} busy={false} sugs={[]}
                world={world} logEndRef={logEndRef}
              />
            </div>
          </div>
        )}

        {/* ── Bottom story drawer ── */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 10,
          background: storyMin
            ? "rgba(10,5,24,0.96)"
            : "linear-gradient(to top, rgba(10,5,24,0.98) 0%, rgba(10,5,24,0.92) 55%, rgba(10,5,24,0.0) 100%)",
          paddingTop: storyMin ? 0 : 60,
          transition: "padding-top 0.25s ease",
        }}>
          {/* Header row with controls */}
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "6px 18px 4px",
            borderTop: storyMin ? "1px solid rgba(212,165,120,0.08)" : "none",
          }}>
            <button
              onClick={() => setHistoryOpen(true)}
              style={headerBtnStyle()}
            >
              ≡ Story {log.length > 0 ? `(${log.length})` : ""}
            </button>
            <button
              onClick={() => setSidebarOpen(true)}
              style={headerBtnStyle()}
            >
              ◈ Stats
            </button>
            <div style={{ flex: 1 }} />
            <button
              onClick={() => setStoryMin(!storyMin)}
              style={{ ...headerBtnStyle(), border: "none", color: "rgba(212,165,120,0.25)", fontSize: 13 }}
            >
              {storyMin ? "▴ show" : "▾"}
            </button>
          </div>

          {/* Latest narrative — fades in after image ready */}
          {!storyMin && (
            <div style={{
              padding: "4px 20px 6px",
              maxHeight: "38vh", overflowY: "auto",
              opacity: imageReady ? 1 : 0,
              transition: "opacity 0.8s ease 0.1s",
              pointerEvents: imageReady ? "auto" : "none",
            }}>
              <DialogueBox
                log={log}
                busy={busy}
                sugs={sugs}
                onSugClick={handleAction}
                world={world}
                logEndRef={logEndRef}
                compact
              />
            </div>
          )}

          <ActionBar
            input={input}
            onInputChange={setInput}
            onAction={handleAction}
            busy={busy}
            err={err}
          />
        </div>
      </div>

      {seedOpen && (
        <SeedModal
          seedText={seedText} onChange={setSeedText}
          onLoad={loadSeed} onClose={() => setSeedOpen(false)}
          phase={phase}
        />
      )}
    </div>
  );
}

function headerBtnStyle() {
  return {
    background: "transparent",
    border: "1px solid rgba(212,165,120,0.15)",
    color: "rgba(212,165,120,0.4)",
    padding: "3px 12px", cursor: "pointer",
    fontSize: 12, fontFamily: "'Quicksand', sans-serif",
    fontWeight: 600, borderRadius: 10,
    letterSpacing: 0.5,
  };
}
