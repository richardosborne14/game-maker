import { useState, useRef, useEffect } from "react";

const BASE_WORLD = {
  character: { name: "", health: 100, maxHealth: 100, stamina: 100 },
  inventory: ["battered crowbar", "half-full water bottle", "disposable lighter"],
  location: {
    name: "Abandoned mas, Vallée de la Vézère",
    description: "Limestone walls cracked and vine-eaten. Dawn bleeds through broken shutters.",
    exits: ["D706 road heading south", "dense oak forest north", "collapsed barn 50m east"],
  },
  resources: { food: 1, water: 1, meds: 0, fuel: 0 },
  threats: [],
  worldFacts: [
    "Dordogne valley France 2031 Year 3 of the Collapse",
    "Infected move slowly alone but hunt by sound and smell — packs of 5+ are lethal",
    "Montignac town centre is overrun — the caves became mass graves in Year 1",
    "Survivor camp near Les Eyzies — rumoured doctor and shortwave radio",
    "Diesel fuel and antibiotics more valuable than gold",
    "Night is extremely dangerous — dawn gives the most cover",
  ],
  turn: 0,
  timeOfDay: "dawn",
  sessionGoal: "",
};

const buildSystem = (world) =>
  `You are ORACLE, brutal AI Game Master for DEAD ZONE — post-collapse rural France (Dordogne valley 2031). Lore: ${world.worldFacts.join(" | ")}. Rules: Narrative 3-5 sentences vivid present tense Perigord Noir detail. Real consequences. 35% complication on reckless actions. Stamina costs 10-20 exertion restores 20-30 rest. Advance timeOfDay every 3 turns dawn morning midday afternoon dusk night. Night is deadly. Death possible set eventType death when hp<=0. Suggest 4 contextual actions. Respond ONLY with raw JSON no backticks no markdown no preamble. Start with { end with }. Format: {"narrative":"string","updatedState":{"character":{"name":"string","health":100,"maxHealth":100,"stamina":100},"inventory":["item"],"location":{"name":"string","description":"string","exits":["string"]},"resources":{"food":0,"water":0,"meds":0,"fuel":0},"threats":[],"turn":1,"timeOfDay":"dawn"},"suggestedActions":["","","",""],"eventType":"normal"}`;

const TIME_ICON = { dawn:"🌅", morning:"☀️", midday:"🔆", afternoon:"🌤️", dusk:"🌆", night:"🌙" };
const EV_COLOR  = { normal:"#8a7a5a", threat:"#c43030", discovery:"#4a9060", injury:"#c46030", death:"#cc0000", success:"#5aaa40" };
const EV_LABEL  = { normal:"—", threat:"⚠ THREAT", discovery:"◆ FIND", injury:"✚ INJURY", death:"✝ DEAD", success:"★ WIN" };

const SB = (bg="#c8a030", color="#070705", border="none") => ({
  background:bg, color, border, padding:"8px 20px", fontSize:13,
  fontWeight:700, letterSpacing:2, cursor:"pointer",
  fontFamily:"'Barlow Condensed',sans-serif", textTransform:"uppercase",
});

export default function DeadZone() {
  const [phase, setPhase]       = useState("setup");
  const [world, setWorld]       = useState(BASE_WORLD);
  const [messages, setMessages] = useState([]);
  const [log, setLog]           = useState([]);
  const [input, setInput]       = useState("");
  const [busy, setBusy]         = useState(false);
  const [sugs, setSugs]         = useState([]);
  const [charName, setCharName] = useState("");
  const [goalText, setGoalText] = useState("");
  const [seedOpen, setSeedOpen] = useState(false);
  const [seedText, setSeedText] = useState("");
  const [err, setErr]           = useState("");
  const logEndRef = useRef(null);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Barlow+Condensed:wght@300;400;600;700&display=swap";
    document.head.appendChild(link);
    return () => { try { document.head.removeChild(link); } catch {} };
  }, []);

  useEffect(() => { logEndRef.current?.scrollIntoView({ behavior:"smooth" }); }, [log, busy]);

  const callOracle = async (action, curWorld, curMsgs) => {
    setBusy(true);
    setErr("");
    const stateStr = `HP:${curWorld.character.health}/${curWorld.character.maxHealth} STA:${curWorld.character.stamina} LOC:${curWorld.location.name} INV:${curWorld.inventory.join("|")} food:${curWorld.resources.food} water:${curWorld.resources.water} meds:${curWorld.resources.meds} fuel:${curWorld.resources.fuel} threats:${curWorld.threats.join(";")||"none"} turn:${curWorld.turn} time:${curWorld.timeOfDay}`;
    const allMsgs = [...curMsgs, { role:"user", content:`WORLD STATE: ${stateStr}\nPLAYER ACTION: ${action}` }];

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: buildSystem(curWorld),
          messages: allMsgs,
        }),
      });

      const rawText = await res.text();

      let envelope;
      try { envelope = JSON.parse(rawText); }
      catch { setErr(`HTTP ${res.status} — ${rawText.slice(0,200)}`); return; }

      if (!res.ok || envelope.error) {
        setErr(`API ${res.status} — ${envelope.error?.message || envelope.error?.type || "unknown"}`);
        return;
      }

      const oracleRaw = envelope.content?.find(b => b.type === "text")?.text || "";
      if (!oracleRaw) { setErr("Empty oracle response"); return; }

      const m = oracleRaw.match(/\{[\s\S]*\}/);
      if (!m) { setErr("No JSON block — oracle said: " + oracleRaw.slice(0,120)); return; }

      let parsed;
      try { parsed = JSON.parse(m[0]); }
      catch (e) { setErr("JSON parse fail: " + e.message); return; }

      const nw = { ...curWorld, ...parsed.updatedState, worldFacts:curWorld.worldFacts, sessionGoal:curWorld.sessionGoal };
      setWorld(nw);
      setSugs(parsed.suggestedActions || []);
      setMessages([...allMsgs, { role:"assistant", content:oracleRaw }]);
      setLog(prev => [...prev, {
        id: Date.now(),
        turn: parsed.updatedState?.turn ?? curWorld.turn + 1,
        time: parsed.updatedState?.timeOfDay || curWorld.timeOfDay,
        action,
        narrative: parsed.narrative || "(silence)",
        event: parsed.eventType || "normal",
      }]);
      if (parsed.eventType === "death") setPhase("dead");

    } catch (e) {
      setErr("Signal lost: " + e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStart = async () => {
    if (!charName.trim()) return;
    const name = charName.trim();
    const goal = goalText.trim() || "survive and scavenge for supplies";
    const w = { ...BASE_WORLD, character:{ ...BASE_WORLD.character, name }, sessionGoal:goal };
    setWorld(w);
    setPhase("playing");
    await callOracle(`Open the scene. ${name} wakes at dawn. Goal: "${goal}"`, w, []);
  };

  const handleAction = async (text) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput("");
    await callOracle(t, world, messages);
  };

  const saveSeed = () => { setSeedText(JSON.stringify({ world, messages }, null, 2)); setSeedOpen(true); };

  const loadSeed = () => {
    try {
      const d = JSON.parse(seedText);
      const w = d.world || d;
      setWorld(w); setMessages(d.messages || []);
      setLog([{ id:Date.now(), turn:w.turn, time:w.timeOfDay, action:"SEED LOADED", narrative:`Signal restored. ${w.character.name} continues from ${w.location?.name}.`, event:"discovery" }]);
      setSugs([]); setPhase("playing"); setSeedOpen(false);
    } catch { setErr("Invalid seed JSON"); }
  };

  const reset = () => { setPhase("setup"); setLog([]); setMessages([]); setSugs([]); setWorld(BASE_WORLD); setCharName(""); setGoalText(""); setErr(""); };

  const hp = world.character.health, hpm = world.character.maxHealth;
  const hpCol = (hp/hpm)>0.6?"#3d8a35":(hp/hpm)>0.3?"#c8a030":"#c43030";
  const stCol = world.character.stamina > 50 ? "#3a6abd" : "#c46030";

  const SeedModal = () => (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.88)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200 }}>
      <div style={{ background:"#0a0907", border:"1px solid #2a2010", padding:24, width:520, maxWidth:"92vw" }}>
        <div style={{ fontSize:18, fontWeight:700, letterSpacing:4, color:"#c8a030", marginBottom:12, fontFamily:"'Barlow Condensed',sans-serif" }}>⬡ WORLD SEED</div>
        <div style={{ fontSize:11, color:"#4a3e20", marginBottom:10, fontFamily:"'Share Tech Mono',monospace" }}>COPY TO SAVE · PASTE TO RESUME</div>
        <textarea style={{ width:"100%", height:200, background:"#070705", border:"1px solid #1a1608", color:"#7a6830", padding:10, fontSize:11, fontFamily:"'Share Tech Mono',monospace", resize:"vertical", boxSizing:"border-box", outline:"none" }}
          value={seedText} onChange={e=>setSeedText(e.target.value)} placeholder="Paste saved seed JSON here..." />
        <div style={{ display:"flex", gap:8, marginTop:12 }}>
          {seedText && phase==="playing" && <button style={SB()} onClick={()=>navigator.clipboard?.writeText(seedText)}>COPY</button>}
          {seedText && <button style={SB()} onClick={loadSeed}>LOAD</button>}
          <button style={SB("transparent","#8a7030","1px solid #3a2e10")} onClick={()=>setSeedOpen(false)}>CLOSE</button>
        </div>
      </div>
    </div>
  );

  if (phase === "setup") return (
    <div style={{ background:"#070705", color:"#b89840", minHeight:"100vh", fontFamily:"'Barlow Condensed',sans-serif", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:32, gap:28, position:"relative" }}>
      <div style={{ position:"fixed", inset:0, backgroundImage:"repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.18) 3px,rgba(0,0,0,0.18) 4px)", pointerEvents:"none" }} />
      <div style={{ position:"absolute", inset:0, background:"radial-gradient(ellipse at 50% 40%,rgba(200,160,48,0.04) 0%,transparent 70%)", pointerEvents:"none" }} />
      <div style={{ textAlign:"center", zIndex:1 }}>
        <div style={{ fontSize:80, fontWeight:700, letterSpacing:10, color:"#c8a030", textShadow:"0 0 60px rgba(200,160,48,0.3)", lineHeight:0.9, fontFamily:"'Barlow Condensed',sans-serif" }}>DEAD<br/>ZONE</div>
        <div style={{ fontSize:12, letterSpacing:6, color:"#4a3e18", marginTop:14 }}>DORDOGNE VALLEY · 2031 · ORACLE SYSTEM</div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:18, width:320, zIndex:1 }}>
        <div>
          <div style={{ fontSize:10, letterSpacing:4, color:"#3a2e10", marginBottom:8 }}>SURVIVOR NAME</div>
          <input style={{ background:"transparent", border:"none", borderBottom:"1px solid #3a2e10", color:"#c8a030", padding:"6px 0", fontSize:18, fontFamily:"'Share Tech Mono',monospace", outline:"none", width:"100%", letterSpacing:2 }}
            placeholder="Who are you?" value={charName} onChange={e=>setCharName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleStart()} autoFocus />
        </div>
        <div>
          <div style={{ fontSize:10, letterSpacing:4, color:"#3a2e10", marginBottom:8 }}>SESSION OBJECTIVE (optional)</div>
          <input style={{ background:"transparent", border:"none", borderBottom:"1px solid #2a2008", color:"#8a7030", padding:"6px 0", fontSize:15, fontFamily:"'Share Tech Mono',monospace", outline:"none", width:"100%", letterSpacing:1 }}
            placeholder="e.g. find antibiotics for the camp" value={goalText} onChange={e=>setGoalText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleStart()} />
        </div>
        <button style={{ ...SB(), padding:"14px 0", fontSize:15, letterSpacing:6, opacity:charName.trim()?1:0.4 }} onClick={handleStart} disabled={!charName.trim()}>BEGIN TRANSMISSION</button>
        <button style={{ ...SB("transparent","#5a4a20","1px solid #2a2008"), fontSize:12, letterSpacing:3 }} onClick={()=>{setSeedText("");setSeedOpen(true);}}>↺ RESUME SAVED WORLD</button>
      </div>
      <div style={{ fontSize:11, letterSpacing:2, color:"#3a2e10", textAlign:"center", maxWidth:360, lineHeight:1.8, zIndex:1 }}>30-MIN SURVIVAL · DORDOGNE VALLEY · GATHER RESOURCES · DODGE THE INFECTED</div>
      {seedOpen && <SeedModal />}
    </div>
  );

  if (phase === "dead") return (
    <div style={{ background:"#070705", minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:20, fontFamily:"'Barlow Condensed',sans-serif" }}>
      <div style={{ fontSize:88, fontWeight:700, letterSpacing:12, color:"#c43030", textShadow:"0 0 80px rgba(196,48,48,0.4)" }}>YOU DIED</div>
      <div style={{ fontSize:14, letterSpacing:4, color:"#5a2020", fontFamily:"'Share Tech Mono',monospace" }}>{world.character.name} · TURN {world.turn} · {world.timeOfDay.toUpperCase()}</div>
      <div style={{ display:"flex", gap:12, marginTop:8 }}>
        <button style={SB()} onClick={reset}>NEW SURVIVOR</button>
        <button style={SB("transparent","#c8a030","1px solid #c8a030")} onClick={saveSeed}>SAVE WORLD</button>
      </div>
      {log.length > 0 && <div style={{ maxWidth:480, textAlign:"center", color:"#4a3a20", fontSize:13, fontFamily:"'Share Tech Mono',monospace", lineHeight:1.6, padding:"0 24px", marginTop:8 }}>{log[log.length-1]?.narrative}</div>}
      {seedOpen && <SeedModal />}
    </div>
  );

  return (
    <div style={{ background:"#070705", color:"#b89840", height:"100vh", fontFamily:"'Barlow Condensed',sans-serif", display:"flex", flexDirection:"column", overflow:"hidden" }}>
      <div style={{ position:"fixed", inset:0, backgroundImage:"repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.12) 3px,rgba(0,0,0,0.12) 4px)", pointerEvents:"none", zIndex:0 }} />

      {/* TOP BAR */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"7px 16px", borderBottom:"1px solid #18150a", background:"#090806", flexShrink:0, zIndex:1 }}>
        <div style={{ fontSize:20, fontWeight:700, letterSpacing:6, color:"#c8a030" }}>DEAD ZONE</div>
        <div style={{ display:"flex", gap:14, alignItems:"center", fontFamily:"'Share Tech Mono',monospace", fontSize:12 }}>
          <span style={{ color:"#6a5820" }}>{TIME_ICON[world.timeOfDay]||"?"} {world.timeOfDay.toUpperCase()}</span>
          <span style={{ color:"#3a3018" }}>T:{world.turn}</span>
          <span style={{ color:hpCol }}>HP:{hp}</span>
          {world.threats.length > 0 && <span style={{ color:"#c43030" }}>⚠ {world.threats.length} THREAT{world.threats.length>1?"S":""}</span>}
        </div>
        <div style={{ display:"flex", gap:6 }}>
          {[["SAVE",saveSeed],["LOAD",()=>{setSeedText("");setSeedOpen(true);}],["EXIT",reset]].map(([lbl,fn])=>(
            <button key={lbl} style={{ background:"transparent", border:"1px solid #2a2010", color:"#6a5820", padding:"4px 10px", fontSize:11, letterSpacing:2, cursor:"pointer", fontFamily:"'Barlow Condensed',sans-serif" }} onClick={fn}>{lbl}</button>
          ))}
        </div>
      </div>

      <div style={{ flex:1, display:"flex", overflow:"hidden", zIndex:1 }}>
        {/* SIDEBAR */}
        <div style={{ width:190, borderRight:"1px solid #18150a", padding:12, display:"flex", flexDirection:"column", gap:12, background:"#090806", flexShrink:0, overflowY:"auto" }}>
          <div>
            <div style={{ fontSize:10, letterSpacing:3, color:"#2e2610", marginBottom:4 }}>SURVIVOR</div>
            <div style={{ fontSize:20, fontWeight:600, color:"#c8a030", letterSpacing:2 }}>{world.character.name}</div>
          </div>
          <div>
            <div style={{ fontSize:10, letterSpacing:3, color:"#2e2610", marginBottom:6 }}>VITALS</div>
            {[["HP",hp,hpm,hpCol],["STA",world.character.stamina,100,stCol]].map(([lbl,val,max,col])=>(
              <div key={lbl} style={{ marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"#5a4a20", marginBottom:3 }}>
                  <span>{lbl}</span><span style={{ fontFamily:"'Share Tech Mono',monospace", color:col }}>{val}/{max}</span>
                </div>
                <div style={{ background:"#14120a", height:5 }}>
                  <div style={{ width:`${Math.max(0,Math.min(100,(val/max)*100))}%`, height:"100%", background:col, transition:"width 0.6s" }} />
                </div>
              </div>
            ))}
          </div>
          <div>
            <div style={{ fontSize:10, letterSpacing:3, color:"#2e2610", marginBottom:6 }}>RESOURCES</div>
            {[["🍞","FOOD",world.resources.food],["💧","WATER",world.resources.water],["💊","MEDS",world.resources.meds],["⛽","FUEL",world.resources.fuel]].map(([icon,lbl,val])=>(
              <div key={lbl} style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:"#5a4a20", borderBottom:"1px solid #12100a", padding:"3px 0" }}>
                <span>{icon} {lbl}</span>
                <span style={{ fontFamily:"'Share Tech Mono',monospace", color:val>0?"#b89840":"#2a2010" }}>{val}</span>
              </div>
            ))}
          </div>
          <div>
            <div style={{ fontSize:10, letterSpacing:3, color:"#2e2610", marginBottom:6 }}>INVENTORY</div>
            {world.inventory.length > 0
              ? world.inventory.map((item,i)=><div key={i} style={{ fontSize:12, color:"#7a6428", padding:"2px 0", borderBottom:"1px solid #12100a", fontFamily:"'Share Tech Mono',monospace", lineHeight:1.5 }}>· {item}</div>)
              : <div style={{ fontSize:12, color:"#2a2010", fontFamily:"'Share Tech Mono',monospace" }}>empty</div>}
          </div>
          {world.threats.length > 0 && (
            <div>
              <div style={{ fontSize:10, letterSpacing:3, color:"#c43030", marginBottom:4 }}>⚠ THREATS</div>
              {world.threats.map((t,i)=><div key={i} style={{ fontSize:12, color:"#c43030", padding:"2px 0", fontFamily:"'Share Tech Mono',monospace", lineHeight:1.5 }}>{t}</div>)}
            </div>
          )}
          <div style={{ marginTop:"auto" }}>
            <div style={{ fontSize:10, letterSpacing:3, color:"#2e2610", marginBottom:4 }}>MISSION</div>
            <div style={{ fontSize:12, color:"#5a4a28", lineHeight:1.5, fontStyle:"italic" }}>{world.sessionGoal}</div>
          </div>
        </div>

        {/* MAIN LOG + INPUT */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
          <div style={{ flex:1, overflowY:"auto", padding:"16px 20px", display:"flex", flexDirection:"column", gap:18 }}>
            {log.map(entry=>(
              <div key={entry.id} style={{ borderLeft:`2px solid ${EV_COLOR[entry.event]||"#8a7a5a"}`, paddingLeft:14 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:5 }}>
                  <span style={{ fontSize:11, color:"#2e2610", letterSpacing:2, fontFamily:"'Share Tech Mono',monospace" }}>T:{entry.turn} · {(entry.time||"").toUpperCase()}</span>
                  <span style={{ fontSize:12, color:"#4a3e20", fontStyle:"italic", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:260 }}>{entry.action}</span>
                  <span style={{ marginLeft:"auto", fontSize:10, color:EV_COLOR[entry.event], letterSpacing:2, whiteSpace:"nowrap" }}>{EV_LABEL[entry.event]||"—"}</span>
                </div>
                <div style={{ fontSize:15, lineHeight:1.65, color:"#b89840", fontFamily:"'Share Tech Mono',monospace" }}>{entry.narrative}</div>
              </div>
            ))}
            {busy && <div style={{ color:"#3a3018", fontFamily:"'Share Tech Mono',monospace", fontSize:13 }}>▓▓▓░░░ ORACLE PROCESSING...</div>}
            <div ref={logEndRef} />
          </div>

          <div style={{ borderTop:"1px solid #18150a", padding:"12px 16px", background:"#090806", flexShrink:0 }}>
            {err && <div style={{ color:"#c43030", fontSize:12, fontFamily:"'Share Tech Mono',monospace", marginBottom:8, wordBreak:"break-all" }}>⚡ {err}</div>}
            {sugs.length > 0 && (
              <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 }}>
                {sugs.map((s,i)=>(
                  <button key={i} disabled={busy} onClick={()=>handleAction(s)}
                    style={{ background:"transparent", border:"1px solid #2a2010", color:"#8a7030", padding:"5px 10px", fontSize:12, cursor:busy?"default":"pointer", fontFamily:"'Barlow Condensed',sans-serif", lineHeight:1.3, textAlign:"left", opacity:busy?0.4:1 }}>
                    [{i+1}] {s}
                  </button>
                ))}
              </div>
            )}
            <div style={{ display:"flex", gap:8, alignItems:"center" }}>
              <span style={{ color:"#3a3018", fontFamily:"'Share Tech Mono',monospace", fontSize:16 }}>›</span>
              <input
                style={{ flex:1, background:"transparent", border:"none", borderBottom:"1px solid #2a2010", color:"#c8a030", fontSize:14, padding:"6px 0", outline:"none", fontFamily:"'Share Tech Mono',monospace" }}
                placeholder="Type any action..."
                value={input} onChange={e=>setInput(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&handleAction(input)}
                disabled={busy}
              />
              <button disabled={busy||!input.trim()} onClick={()=>handleAction(input)}
                style={{ background:busy||!input.trim()?"#14120a":"#c8a030", color:busy||!input.trim()?"#3a3018":"#070705", padding:"7px 18px", border:"none", cursor:busy||!input.trim()?"default":"pointer", fontSize:13, fontWeight:700, letterSpacing:2, fontFamily:"'Barlow Condensed',sans-serif" }}>
                EXECUTE
              </button>
            </div>
          </div>
        </div>
      </div>

      {seedOpen && <SeedModal />}
    </div>
  );
}
