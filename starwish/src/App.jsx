import { useState, useRef, useEffect } from "react";

import { BASE_WORLD, mergeWorld } from "./state/baseWorld";
import {
  makeNewCharacter,
  saveCharacter,
  buildPosePortraitPrompt,
} from "./state/characterLibrary";
import { buildSystem } from "./prompts/oracleSystem";
import { callOracle, buildUserMessage } from "./api/oracle";
import { generatePosePortrait } from "./api/imageGen";
import { createTTS } from "./api/tts";

import TopBar           from "./components/TopBar";
import ScenePanel       from "./components/ScenePanel";
import Sidebar          from "./components/Sidebar";
import DialogueBox      from "./components/DialogueBox";
import ActionBar        from "./components/ActionBar";
import SetupScreen      from "./components/SetupScreen";
import CharacterCreator from "./components/CharacterCreator";
import StoryPlanner     from "./components/StoryPlanner";
import ChapterCard      from "./components/ChapterCard";
import EndingScreen     from "./components/EndingScreen";
import SeedModal        from "./components/SeedModal";

// ── Phase flow: "setup" → "create" → "plan" → "playing" → "ending" ────────────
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

  // Narration
  const ttsRef = useRef(null);
  if (!ttsRef.current && typeof window !== "undefined") {
    ttsRef.current = createTTS();
  }
  const [autoNarrate, setAutoNarrate] = useState(false);
  const lastSpokenIdRef = useRef(null);

  // Characters (managed separately so the Creator can update them live)
  const [protagonist,  setProtagonist]  = useState(() => makeNewCharacter("protagonist"));
  const [loveInterest, setLoveInterest] = useState(() => makeNewCharacter("loveInterest"));
  const [bestFriend,   setBestFriend]   = useState(() => makeNewCharacter("bestFriend"));

  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log, busy]);

  // Auto-narrate the latest log entry when toggled on
  useEffect(() => {
    if (!autoNarrate || log.length === 0 || busy) return;
    const last = log[log.length - 1];
    if (last.id === lastSpokenIdRef.current) return;
    if (!last.narrative) return;
    // Wait for the scene image to land before reading aloud — feels less jarring
    if (!imageReady) return;
    lastSpokenIdRef.current = last.id;
    ttsRef.current?.speak(last.narrative);
  }, [log, autoNarrate, busy, imageReady]);

  const toggleAutoNarrate = () => {
    setAutoNarrate((prev) => {
      const next = !prev;
      if (!next) ttsRef.current?.stop();
      return next;
    });
  };

  // ── Lazy pose portrait generation ─────────────────────────────────────────
  const triggerPoseGenIfNeeded = (curWorld) => {
    const present = curWorld.presentCharacters || [];
    const poses = curWorld.poses || {};

    present.forEach((role) => {
      const char = curWorld[role];
      if (!char || !char.seed) return;
      const pose = poses[role] || "neutral";
      // If we already have this pose cached in session state, do nothing.
      if (char.portraits?.[pose]) return;
      // Don't regenerate the neutral pose if a legacy portraitUrl exists — use it as neutral.
      if (pose === "neutral" && char.portraitUrl && !char.portraits?.neutral) {
        // Backfill the portraits map in session state (no network call, no persistence needed)
        setWorld((prev) => {
          if (!prev[role]) return prev;
          return {
            ...prev,
            [role]: {
              ...prev[role],
              portraits: { ...(prev[role].portraits || {}), neutral: prev[role].portraitUrl },
            },
          };
        });
        return;
      }

      // Fire-and-forget pose gen — result lives only in session state (no localStorage)
      const prompt = buildPosePortraitPrompt(char, pose);
      generatePosePortrait(prompt, char.seed).then((url) => {
        if (!url) return;
        setWorld((prev) => {
          if (!prev[role]) return prev;
          return {
            ...prev,
            [role]: {
              ...prev[role],
              portraits: { ...(prev[role].portraits || {}), [pose]: url },
            },
          };
        });
      });
    });
  };

  // ── Oracle call ───────────────────────────────────────────────────────────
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

      // Lazy pose generation for any present-but-uncached poses
      triggerPoseGenIfNeeded(nw);

    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleCharacterChange = (role, updated) => {
    if (role === "protagonist") setProtagonist(updated);
    else if (role === "loveInterest") setLoveInterest(updated);
    else setBestFriend(updated);
  };

  const handleCreatorDone = () => {
    // Persist characters to library and advance to the Story Planner phase.
    saveCharacter({ ...protagonist,  role: "protagonist" });
    saveCharacter({ ...loveInterest, role: "loveInterest" });
    saveCharacter({ ...bestFriend,   role: "bestFriend" });
    setPhase("plan");
  };

  const handlePlannerDone = async ({ theme, mood, wish }) => {
    const seed = Math.floor(Math.random() * 2147483647);
    setImageSeed(seed);

    const w = {
      ...BASE_WORLD,
      protagonist:  { ...protagonist,  role: "protagonist" },
      loveInterest: { ...loveInterest, role: "loveInterest" },
      bestFriend:   { ...bestFriend,   role: "bestFriend" },
      theme:        theme || null,
      mood:         mood  || null,
      sessionGoal:  wish  || "",
    };
    setWorld(w);
    setPhase("playing");

    setChapterCardNum(1);
    setShowChapterCard(true);

    const wishLine = wish ? ` Her wish: "${wish}".` : "";
    await runOracle(
      `Begin the story. ${protagonist.name} arrives — open the world with a vivid scene that fits the chosen theme and mood.${wishLine}`,
      w,
      []
    );
  };

  const handleAction = async (text) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput("");
    // Stop any in-progress narration so user input feels responsive
    ttsRef.current?.stop();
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

      // Re-attach character objects + safe defaults for new fields
      const protagonist  = chars.protagonist  || w.protagonist  || null;
      const loveInterest = chars.loveInterest || w.loveInterest || null;
      const bestFriend   = chars.bestFriend   || w.bestFriend   || null;

      // If the save has no presentCharacters (e.g. saved before first turn),
      // default to showing the protagonist so portraits are visible on resume.
      const savedPresent = Array.isArray(w.presentCharacters) ? w.presentCharacters : [];
      const presentCharacters = savedPresent.length > 0 ? savedPresent
        : protagonist ? ["protagonist"] : [];

      const normWorld = {
        ...BASE_WORLD,
        ...w,
        stats:           { ...BASE_WORLD.stats, ...(w.stats || {}) },
        poses:           { ...BASE_WORLD.poses, ...(w.poses || {}) },
        storyPlan:       w.storyPlan       ?? null,
        storyMemory:     Array.isArray(w.storyMemory)     ? w.storyMemory     : [],
        recentBeats:     Array.isArray(w.recentBeats)     ? w.recentBeats     : [],
        usedSuggestions: Array.isArray(w.usedSuggestions) ? w.usedSuggestions : [],
        theme:           w.theme           ?? null,
        mood:            w.mood            ?? null,
        protagonist,
        loveInterest,
        bestFriend,
        presentCharacters,
      };

      const isUnstarted = normWorld.turn === 0;

      setWorld(normWorld);
      setMessages(d.messages || []);

      if (!isUnstarted) {
        setLog([{
          id: Date.now(), turn: normWorld.turn,
          time: normWorld.timeOfDay,
          action: "STORY RESUMED",
          narrative: `The story continues… ${normWorld.protagonist?.name || "our heroine"} picks up where she left off.`,
          event: "normal", speaker: null,
        }]);
        setImageReady(true);  // no image to wait for on resume
      } else {
        // Story was saved before the first turn — clear the log and let Oracle open it
        setLog([]);
        setImageReady(false);
      }

      setSugs([]);
      setPhase("playing");
      setSeedOpen(false);
      setSessionStarted(true);
      setErr("");

      // Auto-begin if the story never actually started
      if (isUnstarted) {
        setChapterCardNum(1);
        setShowChapterCard(true);
        const wishLine = normWorld.sessionGoal ? ` Her wish: "${normWorld.sessionGoal}".` : "";
        runOracle(
          `Begin the story. ${normWorld.protagonist?.name || "Our heroine"} arrives — open the world with a vivid scene that fits the chosen theme and mood.${wishLine}`,
          normWorld,
          []
        );
      }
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
    ttsRef.current?.stop();
    setAutoNarrate(false);
    lastSpokenIdRef.current = null;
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

  // ── Phase: create (character builder) ─────────────────────────────────────
  if (phase === "create") return (
    <CharacterCreator
      protagonist={protagonist}
      loveInterest={loveInterest}
      bestFriend={bestFriend}
      onChange={handleCharacterChange}
      onDone={handleCreatorDone}
    />
  );

  // ── Phase: plan (story theme/mood/wish) ───────────────────────────────────
  if (phase === "plan") return (
    <StoryPlanner
      onBack={() => setPhase("create")}
      onDone={handlePlannerDone}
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
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        <ScenePanel
          imagePrompt={sceneImagePrompt}
          imageSeed={imageSeed}
          world={world}
          onImageReady={() => setImageReady(true)}
        />

        {sidebarOpen && (
          <Sidebar
            world={world}
            log={log}
            onClose={() => setSidebarOpen(false)}
          />
        )}
        {historyOpen && (
          <Sidebar
            world={world}
            log={log}
            historyMode
            onClose={() => setHistoryOpen(false)}
          />
        )}

        {/* Bottom dialogue + input area */}
        <div style={{
          position: "absolute",
          bottom: 0, left: 0, right: 0,
          zIndex: 10,
          background: "linear-gradient(to top, rgba(10,5,24,0.96) 60%, rgba(10,5,24,0.55) 100%)",
          paddingTop: storyMin ? 0 : 60,
          transition: "padding-top 0.25s ease",
        }}>
          {/* Header row with controls */}
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "6px 18px 4px",
            borderTop: storyMin ? "1px solid rgba(212,165,120,0.08)" : "none",
          }}>
            <button onClick={() => setHistoryOpen(true)} style={headerBtnStyle()}>
              ≡ Story {log.length > 0 ? `(${log.length})` : ""}
            </button>
            <button onClick={() => setSidebarOpen(true)} style={headerBtnStyle()}>
              ◈ Stats
            </button>
            <button
              onClick={toggleAutoNarrate}
              style={headerBtnStyle(autoNarrate)}
              title={autoNarrate ? "Auto-narrate is on" : "Auto-narrate is off"}
            >
              {autoNarrate ? "🔊 Narrating" : "🔈 Narrate"}
            </button>
            <div style={{ flex: 1 }} />
            <button
              onClick={() => setStoryMin(!storyMin)}
              style={{ ...headerBtnStyle(), border: "none", color: "rgba(212,165,120,0.55)", fontSize: 13 }}
            >
              {storyMin ? "▴ show" : "▾"}
            </button>
          </div>

          {/* Latest narrative — fades in after image is ready */}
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

function headerBtnStyle(active = false) {
  return {
    background: active ? "rgba(232,200,152,0.16)" : "transparent",
    border: `1px solid ${active ? "rgba(232,200,152,0.55)" : "rgba(212,165,120,0.15)"}`,
    color: active ? "#e8c898" : "rgba(212,165,120,0.4)",
    padding: "3px 12px", cursor: "pointer",
    fontSize: 12, fontFamily: "'Quicksand', sans-serif",
    fontWeight: 600, borderRadius: 10,
    letterSpacing: 0.5,
    transition: "background 0.15s, color 0.15s",
  };
}
