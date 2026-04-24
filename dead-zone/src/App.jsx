import { useState, useRef, useEffect } from "react";

import { BASE_WORLD, applyWoundTicks } from "./state/baseWorld";
import { buildSystem } from "./prompts/oracleSystem";
import { callOracle, buildUserMessage } from "./api/oracle";

import TopBar        from "./components/TopBar";
import ScenePanel    from "./components/ScenePanel";
import Sidebar       from "./components/Sidebar";
import NarrativeLog  from "./components/NarrativeLog";
import ActionBar     from "./components/ActionBar";
import SetupScreen   from "./components/SetupScreen";
import DeathScreen   from "./components/DeathScreen";
import SeedModal     from "./components/SeedModal";

export default function App() {
  const [phase, setPhase]                 = useState("setup");
  const [world, setWorld]                 = useState(BASE_WORLD);
  const [messages, setMessages]           = useState([]);
  const [log, setLog]                     = useState([]);
  const [input, setInput]                 = useState("");
  const [busy, setBusy]                   = useState(false);
  const [sugs, setSugs]                   = useState([]);
  const [sceneImagePrompt, setSceneImagePrompt] = useState(null);
  const [imageSeed, setImageSeed]               = useState(null);
  const [sessionStarted, setSessionStarted]     = useState(false);
  const [storyMin, setStoryMin]           = useState(false);
  const [statsOpen, setStatsOpen]         = useState(false);
  const [historyOpen, setHistoryOpen]     = useState(false);
  const [imageReady, setImageReady]       = useState(false);
  const [seedOpen, setSeedOpen]           = useState(false);
  const [seedText, setSeedText]           = useState("");
  const [err, setErr]                     = useState("");
  const logEndRef = useRef(null);

  // Auto-scroll log
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log, busy]);

  // ── Oracle call ──────────────────────────────────────────────────────────
  const runOracle = async (action, curWorld, curMsgs) => {
    setBusy(true);
    setErr("");

    const systemPrompt = buildSystem(curWorld);
    const userContent  = buildUserMessage(curWorld, action);
    const allMsgs      = [...curMsgs, { role: "user", content: userContent }];

    try {
      const { parsed, rawMessage } = await callOracle(systemPrompt, allMsgs);

      // Merge Oracle's updatedState onto current world, preserving fixed fields
      const us = parsed.updatedState ?? {};
      const nw = {
        ...curWorld,
        ...us,
        character: {
          ...curWorld.character,
          ...(us.character ?? {}),
          // Ensure wound array always exists
          wounds: us.character?.wounds ?? curWorld.character.wounds ?? [],
        },
        // Keep non-Oracle fields intact
        worldFacts:       curWorld.worldFacts,
        sessionGoal:      curWorld.sessionGoal,
        visitedLocations: us.visitedLocations ?? curWorld.visitedLocations ?? [],
        noiseLevel:       us.noiseLevel ?? 0,
      };

      setWorld(nw);
      setSugs(parsed.suggestedActions || []);
      setMessages([...allMsgs, { role: "assistant", content: rawMessage }]);
      setLog((prev) => [
        ...prev,
        {
          id:        Date.now(),
          turn:      us.turn ?? curWorld.turn + 1,
          time:      us.timeOfDay || curWorld.timeOfDay,
          action,
          narrative: parsed.narrative || "(silence)",
          event:     parsed.eventType || "normal",
        },
      ]);

      if (parsed.eventType === "death") setPhase("dead");
      if (!sessionStarted) setSessionStarted(true);

      // Trigger scene image — reset imageReady so story waits for the new image
      if (parsed.imagePrompt) {
        setImageReady(false);
        setSceneImagePrompt(parsed.imagePrompt);
      }

    } catch (e) {
      setErr("Signal lost: " + e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleStart = async (charName, goal) => {
    const w = {
      ...BASE_WORLD,
      character: { ...BASE_WORLD.character, name: charName },
      sessionGoal: goal,
    };
    // Generate a visual seed once per session — keeps art direction consistent
    setImageSeed(Math.floor(Math.random() * 2147483647));
    setWorld(w);
    setPhase("playing");
    await runOracle(
      `Open the scene. ${charName} wakes at dawn. Session goal: "${goal}"`,
      w,
      []
    );
  };

  const handleAction = async (text) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput("");

    // Apply wound ticks before Oracle call
    const { world: tickedWorld, messages: tickMsgs } = applyWoundTicks(world);

    // If wounds killed the player before Oracle even runs
    if (tickedWorld.character.hp <= 0) {
      setWorld(tickedWorld);
      setPhase("dead");
      return;
    }

    // Inject wound tick messages into log
    if (tickMsgs.length > 0) {
      setLog((prev) => [
        ...prev,
        {
          id:        Date.now() - 1,
          turn:      tickedWorld.turn,
          time:      tickedWorld.timeOfDay,
          action:    "— wound tick —",
          narrative: tickMsgs.join(" · "),
          event:     "injury",
        },
      ]);
    }

    await runOracle(t, tickedWorld, messages);
  };

  const saveSeed = () => {
    setSeedText(JSON.stringify({ world, messages }, null, 2));
    setSeedOpen(true);
  };

  const loadSeed = () => {
    try {
      const d = JSON.parse(seedText);
      const w = d.world || d;
      const char = w.character || {};

      // Normalise old schema (health/maxHealth) → new (hp/maxHp)
      const normChar = {
        ...char,
        hp:     char.hp     ?? char.health    ?? 100,
        maxHp:  char.maxHp  ?? char.maxHealth ?? 100,
        wounds: char.wounds ?? [],
      };
      const normWorld = {
        ...BASE_WORLD, ...w,
        character:        normChar,
        noiseLevel:       w.noiseLevel       ?? 0,
        visitedLocations: w.visitedLocations ?? [],
      };

      setWorld(normWorld);
      setMessages(d.messages || []);
      setLog([{
        id: Date.now(), turn: normWorld.turn, time: normWorld.timeOfDay,
        action: "SEED LOADED",
        narrative: `Signal restored. ${normChar.name} continues from ${normWorld.location?.name}.`,
        event: "discovery",
      }]);
      setSugs([]);
      setPhase("playing");
      setSeedOpen(false);
      setSessionStarted(true);
      setErr("");
    } catch {
      setErr("Invalid seed JSON");
    }
  };

  const reset = () => {
    setPhase("setup");
    setLog([]); setMessages([]); setSugs([]);
    setWorld(BASE_WORLD); setInput(""); setErr("");
    setSessionStarted(false); setSceneImagePrompt(null); setImageSeed(null);
    setStoryMin(false); setStatsOpen(false); setHistoryOpen(false); setImageReady(false);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  if (phase === "setup") return (
    <>
      <SetupScreen
        onStart={handleStart}
        onResume={() => { setSeedText(""); setSeedOpen(true); }}
      />
      {seedOpen && (
        <SeedModal
          seedText={seedText}
          onChange={setSeedText}
          onLoad={loadSeed}
          onClose={() => setSeedOpen(false)}
          phase={phase}
        />
      )}
    </>
  );

  if (phase === "dead") return (
    <>
      <DeathScreen
        world={world}
        log={log}
        onReset={reset}
        onSave={saveSeed}
      />
      {seedOpen && (
        <SeedModal
          seedText={seedText}
          onChange={setSeedText}
          onLoad={loadSeed}
          onClose={() => setSeedOpen(false)}
          phase={phase}
        />
      )}
    </>
  );

  // ── Playing ───────────────────────────────────────────────────────────────
  const monoSm = { fontFamily: "'Share Tech Mono', monospace", fontSize: 10, letterSpacing: 2 };
  const overlayBtn = {
    background: "transparent", border: "1px solid #2a2010",
    color: "#4a3e20", padding: "3px 10px", cursor: "pointer",
    ...monoSm,
  };

  return (
    <div style={{
      background: "#070705", color: "#b89840",
      height: "100vh", fontFamily: "'Barlow Condensed', sans-serif",
      display: "flex", flexDirection: "column", overflow: "hidden",
      position: "relative",
    }}>
      <div className="crt-scanlines" />

      <TopBar
        world={world}
        phase={phase}
        sessionStarted={sessionStarted}
        onSave={saveSeed}
        onLoad={() => { setSeedText(""); setSeedOpen(true); }}
        onExit={reset}
      />

      {/* ── Playing area: image fills 100%, everything else overlaid ── */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        <ScenePanel
          imagePrompt={sceneImagePrompt}
          imageSeed={imageSeed}
          onImageReady={() => setImageReady(true)}
        />

        {/* ── STATS slide-in overlay ── */}
        {statsOpen && (
          <div style={{ position: "absolute", inset: 0, zIndex: 30, display: "flex" }}>
            <Sidebar
              world={world}
              onLocationClick={(name) => { setInput(`[returning to: ${name}] `); setStatsOpen(false); }}
            />
            {/* Click backdrop to dismiss */}
            <div style={{ flex: 1, cursor: "pointer" }} onClick={() => setStatsOpen(false)} />
          </div>
        )}

        {/* ── HISTORY full overlay ── */}
        {historyOpen && (
          <div style={{
            position: "absolute", inset: 0, zIndex: 30,
            background: "rgba(7,7,5,0.96)", display: "flex", flexDirection: "column",
          }}>
            <div style={{
              padding: "10px 16px", borderBottom: "1px solid #18150a",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <span style={monoSm}>◄ TRANSMISSION LOG — {log.length} TURN{log.length !== 1 ? "S" : ""}</span>
              <button onClick={() => setHistoryOpen(false)} style={overlayBtn}>✕ CLOSE</button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "12px 20px", display: "flex", flexDirection: "column", gap: 18 }}>
              <NarrativeLog
                log={log}
                busy={false}
                sugs={[]}
                currentExits={[]}
                logEndRef={logEndRef}
              />
            </div>
          </div>
        )}

        {/* ── Bottom story drawer ── */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 10,
          // gradient fade — transparent at top, opaque at bottom
          background: storyMin
            ? "rgba(7,7,5,0.94)"
            : "linear-gradient(to top, rgba(7,7,5,0.97) 0%, rgba(7,7,5,0.94) 60%, rgba(7,7,5,0.0) 100%)",
          paddingTop: storyMin ? 0 : 52,
          transition: "padding-top 0.25s ease",
        }}>
          {/* Header row: LOG + STATS buttons, minimise toggle */}
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "6px 20px 4px", borderTop: storyMin ? "1px solid #18150a" : "none",
          }}>
            <button onClick={() => setHistoryOpen(true)} style={overlayBtn}>
              ≡ LOG{log.length > 0 ? ` (${log.length})` : ""}
            </button>
            <button onClick={() => setStatsOpen(true)} style={overlayBtn}>
              ◈ STATS
            </button>
            <div style={{ flex: 1 }} />
            <button
              onClick={() => setStoryMin(!storyMin)}
              style={{ ...overlayBtn, border: "none", color: "#3a3018", fontSize: 12 }}
            >
              {storyMin ? "▴ STORY" : "▾"}
            </button>
          </div>

          {/* Latest narrative — fades in only after image is ready */}
          {!storyMin && (
            <div style={{
              padding: "4px 20px 8px", maxHeight: "35vh", overflowY: "auto",
              opacity: imageReady ? 1 : 0,
              transition: "opacity 0.9s ease 0.15s",
              pointerEvents: imageReady ? "auto" : "none",
            }}>
              <NarrativeLog
                log={log}
                busy={busy}
                sugs={sugs}
                currentExits={world.location?.exits ?? []}
                onExitClick={(exit) => setInput(`Move to ${exit}`)}
                onSugClick={handleAction}
                compact
              />
            </div>
          )}

          {/* Input bar */}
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
          seedText={seedText}
          onChange={setSeedText}
          onLoad={loadSeed}
          onClose={() => setSeedOpen(false)}
          phase={phase}
        />
      )}
    </div>
  );
}
