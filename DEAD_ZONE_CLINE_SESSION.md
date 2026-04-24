# DEAD ZONE — LOCAL BUILD SESSION PLAN
### Cline + VS Code + Claude Sonnet + Nano Banana 2
---

## BEFORE YOU START

### 1. Scaffold the project (terminal, not Cline)
```bash
npm create vite@latest dead-zone -- --template react
cd dead-zone
npm install
npm run dev
```

### 2. Get your API keys
| Key | Where | Cost |
|-----|-------|------|
| `ANTHROPIC_API_KEY` | console.anthropic.com | ~$0.003/turn (Sonnet) |
| `GEMINI_API_KEY` | aistudio.google.com | Free tier: 1500 images/day |

### 3. Create `.env` in project root
```
VITE_ANTHROPIC_KEY=sk-ant-...
VITE_GEMINI_KEY=AIza...
```

### 4. Add `.env` to `.gitignore` (it's already there in Vite projects, double-check)

### 5. Copy in the existing game logic
- Paste the current `DeadZoneRPG.jsx` artifact code into `src/App.jsx`
- Delete `src/App.css`, `src/index.css` default content
- Wire API keys: replace hardcoded fetch headers to use `import.meta.env.VITE_ANTHROPIC_KEY`

---

## THE CLINE SESSION — PASTE THESE IN ORDER

Work through these one at a time. Review + approve each before moving to the next.
Don't batch them — each one builds on the last and you want to catch issues early.

---

### PROMPT 01 — Project structure & API key wiring

```
I'm building a React + Vite app called Dead Zone — a post-apocalyptic RPG 
powered by Claude as the AI Game Master. The main component is in src/App.jsx.

First, set up the project properly:
1. Install these packages: axios (for API calls)
2. Create src/api/oracle.js — a module that calls the Anthropic Messages API 
   using import.meta.env.VITE_ANTHROPIC_KEY in the Authorization header as 
   "x-api-key". The function signature: 
   callOracle(systemPrompt, messages) → returns parsed JSON game state.
3. Create src/api/imageGen.js — a module that calls the Gemini image generation 
   API using import.meta.env.VITE_GEMINI_KEY. Use the model 
   "gemini-2.0-flash-preview-image-generation". The function signature: 
   generateSceneImage(prompt) → returns a base64 image data URL.
   Handle the Gemini response format: responseModalities ["TEXT","IMAGE"], 
   extract the inline_data.data field from the image part.
4. Update src/App.jsx to import and use these modules instead of inline fetch calls.
Keep the existing game logic, world state, and UI exactly as-is for now.
```

---

### PROMPT 02 — Scene image display

```
Add AI-generated scene images to Dead Zone.

The ORACLE system prompt already returns JSON. Update it to also return an 
"imagePrompt" field — a 15-25 word image generation prompt that describes 
the current scene visually. The prompt should:
- Always include: "post-apocalyptic rural France, Dordogne valley, cinematic, 
  desaturated warm palette, photorealistic"
- Add specific scene details from the narrative (location, time of day, 
  threats, mood)
- Never include people or characters — environment/atmosphere only

In the main game UI:
1. Add a scene image panel above the narrative log, full width, fixed height 
   of 280px
2. After each Oracle response, call generateSceneImage(imagePrompt) in 
   parallel (don't await it before showing the narrative — show narrative 
   immediately, image loads in async)
3. When the image arrives, crossfade it in over 0.8s using CSS transition on 
   opacity
4. Apply a CSS filter to every scene image: 
   contrast(1.1) saturate(0.75) sepia(0.15)
   Plus a ::after pseudo-element with a repeating scanline overlay 
   (2px transparent / 2px rgba(0,0,0,0.08)) for the CRT feel
5. While the image is loading, show the previous image at 40% opacity with 
   a subtle "░░░ SCANNING..." text overlay bottom-left in Share Tech Mono
6. Store the last 3 scene images so the user can click back through them
```

---

### PROMPT 03 — Noise & stealth system

```
Add a noise/stealth mechanic to Dead Zone.

1. Add "noiseLevel" (0-10 integer) to the ORACLE JSON response format
2. Update the Oracle system prompt to include these noise rules:
   - Quiet actions (observing, slow movement, picking up items): noiseLevel 0-2
   - Normal actions (walking, opening doors, talking): noiseLevel 3-5  
   - Loud actions (running, breaking things, combat, vehicle): noiseLevel 6-8
   - Extremely loud (gunshot, explosion, screaming): noiseLevel 9-10
   - If noiseLevel >= 6, Oracle should add a new threat to the threats array: 
     "infected alerted — N heard you [X blocks away]"
   - Cumulative noise: if 3 consecutive turns above 4, escalate existing threats

3. In the sidebar, replace the static threats section header with a 
   NOISE METER:
   - A horizontal bar, dark background, fills with color based on level
   - 0-3: dark green (#2a5a20), label "SILENT"
   - 4-5: amber (#c8a030), label "AUDIBLE"  
   - 6-7: orange (#c85020), label "LOUD"
   - 8-10: red (#c43030) + pulse animation, label "CRITICAL"
   - Show the numeric value and label to the right
   - Below it, keep the threats list as before

4. Add noiseLevel to the world state object so it persists in the seed
```

---

### PROMPT 04 — Wound system

```
Replace the flat HP system in Dead Zone with a typed wound system.

1. Update world state: replace character.health (single number) with:
   {
     hp: 100,
     maxHp: 100,
     wounds: []  // array of wound objects
   }
   Each wound: { type: "bleeding"|"bite"|"fracture"|"exhaustion", 
                 severity: 1-3, turnsActive: 0 }

2. Update Oracle system prompt with wound rules:
   - "bleeding": lose severity HP per turn automatically. Stops with bandage/cloth.
   - "bite": lose 2 HP/turn. MUST use meds within 4 turns or it becomes "infected_bite" 
     losing 5 HP/turn and eventually fatal
   - "fracture": stamina max halved, movement actions cost +10 stamina
   - "exhaustion": stamina recovery halved, sleep/rest removes it
   - Oracle should add wounds via updatedState.character.wounds array
   - Oracle should remove/heal wounds when player treats them with correct items
   - Multiple wounds stack — surviving with 3 wounds should feel desperate

3. Update the vitals sidebar panel:
   - HP bar stays, now sourced from character.hp / character.maxHp
   - Below stamina bar, add a WOUNDS section
   - Each wound shown as a coloured tag: bleeding (red), bite (dark red + pulse), 
     fracture (orange), exhaustion (grey)
   - If wounds array is empty, show "NO WOUNDS" in dark muted green
   - Add wound tick processing: at the start of each turn (before Oracle call), 
     apply bleeding/bite damage to HP automatically and increment turnsActive

4. Update the seed system to include wounds in world state
```

---

### PROMPT 05 — Location memory & mini-map sidebar

```
Add a location memory system to Dead Zone.

1. Add to world state:
   {
     visitedLocations: []  // array of location objects
   }
   Each location: { name: string, turn: number, status: "cleared"|"active_threat"|"looted"|"unknown" }

2. Update Oracle system prompt:
   - When the player moves to a new named location, add it to visitedLocations 
     in updatedState
   - Oracle should update location status based on what happened there:
     cleared = threats eliminated, looted = resources taken, 
     active_threat = known danger remains
   - Oracle should reference visited locations in narrative when relevant 
     ("you pass the barn you cleared on turn 4...")

3. In the sidebar, add a LOCATIONS section below wounds:
   - List up to 6 most recent visited locations
   - Each shown with name, turn visited, and a status icon:
     ✓ cleared (muted green), ⚠ active_threat (amber), ◆ looted (muted gold), 
     ? unknown (grey)
   - Clicking a location name adds it as context to the next action input:
     "[returning to: Tobacco barn]" prepended automatically
   - Cap display at 6, oldest drop off the bottom

4. The current location.exits array already exists — format these as clickable 
   chips below the location name in the main narrative area (not sidebar). 
   Clicking an exit fills the action input with "Move to [exit name]"
```

---

### PROMPT 06 — NPC encounter system

```
Add an NPC encounter system to Dead Zone.

1. Add to Oracle JSON response format:
   "encounter": null | { type: "survivor"|"hostile"|"trader"|"none", 
                          name: string, disposition: "friendly"|"neutral"|"hostile",
                          note: string }

2. Update Oracle system prompt with encounter rules:
   - ~20% chance of encounter per turn when moving through new areas
   - survivor: lonely, scared, may have useful info or supplies, 
     disposition varies by how player approaches
   - hostile: armed scavenger competing for resources, will attack if cornered
   - trader: rare, will exchange items, has specific needs (always wants meds/fuel)
   - Oracle narrates the encounter naturally — don't break the prose style
   - NPC reactions should change based on player's noise level and past actions
   - Encounters can be avoided with stealth (low noise on approach)

3. When encounter is not null, show an ENCOUNTER ALERT panel that slides in 
   from the right edge of the screen:
   - Dark panel, 200px wide, positioned over the right edge of the scene image
   - Shows encounter type icon, name, disposition colour-coded
   - The note text (Oracle's brief description)
   - Fades out after 4 seconds or when player takes their next action
   - Style: same dark amber terminal aesthetic, thin border, slight glow

4. Add encountered NPCs to world state as "knownNPCs" array so Oracle 
   remembers them across turns. Include in seed.
```

---

### PROMPT 07 — Crafting hints system

```
Add a lightweight crafting system to Dead Zone — LLM-judged, no hard-coded recipes.

1. Update Oracle system prompt with crafting rules:
   Oracle should spontaneously suggest crafting possibilities when the player 
   has relevant items in inventory. Examples Oracle should know:
   - rag/cloth + bottle + fuel → molotov cocktail
   - any sharp item + cloth → bandage  
   - rope/wire + stick → makeshift weapon
   - food items + container → ration pack (lasts longer)
   - Oracle generates these naturally — it's not a lookup table, 
     Oracle uses judgement based on what's in inventory
   
2. Add "craftingHint" to Oracle JSON response (optional field, null if nothing relevant):
   { "item1": string, "item2": string, "result": string, "description": string }

3. When craftingHint is not null, show a subtle ⚙ COMBINE hint in the 
   action suggestions area — styled differently from regular action buttons 
   (dashed border, slightly dimmer). Clicking it fills the input with 
   "Combine [item1] and [item2]"

4. When player successfully crafts something, Oracle should:
   - Remove source items from inventory  
   - Add result item to inventory
   - Return eventType "discovery" for the log entry
```

---

### PROMPT 08 — Audio atmosphere

```
Add ambient audio atmosphere to Dead Zone using the Howler.js library.

Install: npm install howler

Audio layers (use royalty-free ambient loops — I'll provide URLs, 
but set up the architecture now with placeholder paths in /public/audio/):

1. Base ambient layer (loops continuously, very low volume 0.15):
   - dawn.mp3 — birds, distant wind  
   - day.mp3 — insects, dry heat
   - dusk.mp3 — low wind, crows
   - night.mp3 — silence, occasional distant moan

2. Threat layer (fades in when threats array is non-empty, volume 0.2):
   - tension.mp3 — low drone, heartbeat

3. Event stings (one-shot, play on log events):
   - discovery.mp3 — quiet positive chime
   - injury.mp3 — sharp hit + pain
   - threat.mp3 — sudden alert sound
   - death.mp3 — deep descending tone

Implementation:
- Base layer switches smoothly (1s crossfade) when timeOfDay changes
- Threat layer fades in/out based on world.threats.length > 0
- Event stings triggered by the "event" field in new log entries
- Add a mute toggle button (🔊/🔇) to the top bar — persisted in localStorage
- All audio initialises only after first user interaction (browser autoplay policy)
```

---

### PROMPT 09 — Session timer & end state

```
Add a session timer to Dead Zone — the game is designed for 30-minute sessions.

1. Add a countdown timer to the top bar:
   - Default: 30 minutes, starts when first Oracle response arrives
   - Displayed as MM:SS in Share Tech Mono, right of the turn counter
   - Color: white > amber (under 10min) > red (under 5min) > pulsing red (under 2min)
   - A settings icon next to it lets player set 15/30/45/60 min before game starts

2. When timer hits zero:
   - Oracle receives one final "SESSION_END" action automatically
   - System prompt note: "SESSION_END means time is up. Write a 3-sentence 
     closing narration summarising what the survivor achieved this session. 
     Return eventType 'session_end'."
   - Show an END OF SESSION screen (similar to death screen but amber not red):
     - "SESSION OVER" heading
     - Turn count, resources gathered, wounds survived
     - Oracle's closing narration displayed
     - Two buttons: "Save World & Return" (saves seed) and "Keep Playing" (adds 15 min)

3. Add a session stats tracker to world state:
   { resourcesGathered: 0, threatsEvaded: 0, threatsEncountered: 0, 
     peakNoiseLevel: 0, distanceTravelled: 0 }
   Oracle increments these in updatedState where relevant.
   Show them on the end screen.
```

---

### PROMPT 10 — Polish & feel

```
Final polish pass for Dead Zone.

1. Startup animation:
   - On first load, the "DEAD ZONE" title should flicker in like a CRT 
     powering up — start invisible, flash to full, drop to 60%, then 
     stabilise at 100% over ~1.2 seconds
   - Add a brief static/noise texture that plays over the whole screen 
     for 0.4s then fades — simulate the monitor turning on

2. Narrative text animation:
   - New narrative entries should appear word by word (not letter by letter — 
     too slow) with a 30ms delay between words
   - While Oracle is processing, show a blinking cursor: ▌ after the last 
     log entry

3. Scene image transitions:
   - Add a very brief (0.15s) white flash between scene images — 
     like a camera shutter or film cut
   - Vignette border on scene images (radial-gradient darkening the edges)

4. Sidebar enhancements:
   - HP and stamina bars should animate smoothly when values change (already 
     have transition: width, make sure easing is ease-out)
   - When HP drops below 30, the entire sidebar gets a very subtle red 
     pulse on the background — danger state
   - Resource values that hit zero should flash amber once then go dark

5. Input area:
   - Action suggestion buttons: on hover, show a very faint background 
     highlight and shift 2px left (like pressing a key)
   - After submitting an action, clear input immediately and show a brief 
     "TRANSMITTING..." state on the EXECUTE button before Oracle responds

6. Seed modal:
   - Add a "GENERATE SHARE CODE" button that base64-encodes just the 
     world state (not full message history) into a short-ish string the 
     player can share — recipients can start a fresh session in the same world
```

---

## ARCHITECTURE NOTES FOR CLINE

Keep these in mind when reviewing Cline's output:

**API call pattern** — Oracle call and image gen should run like this:
```js
// Don't block narrative on image
const oracleResult = await callOracle(...)
updateGameState(oracleResult)        // instant
generateSceneImage(oracleResult.imagePrompt)  // async, non-blocking
  .then(url => setSceneImage(url))
```

**State shape** — keep world state serialisable (no functions, no DOM refs). 
The seed is JSON.stringify(worldState) — if it breaks JSON, it breaks saves.

**Oracle prompt length** — the system prompt grows as mechanics are added. 
If you start hitting context issues, move the lore/worldFacts into a 
separate "lore injection" that only gets included every 5 turns.

**Image gen rate** — Gemini free tier is 1500 images/day but rate-limited 
per minute. Add a simple debounce: if Oracle responds within 2s of last 
image gen, skip image gen for that turn and reuse the previous image.

**Cline tip** — if a prompt produces messy output, ask:
"Review what you just wrote and check for: unused imports, 
inline styles that should be CSS variables, any fetch calls 
that aren't using the api/ modules, any hardcoded API keys."

---

## ESTIMATED SESSION TIME

| Prompt | Work | Time |
|--------|------|------|
| 01 Setup | Scaffolding + API modules | 10 min |
| 02 Images | Image panel + Gemini integration | 20 min |
| 03 Noise | Mechanic + sidebar bar | 15 min |
| 04 Wounds | State + sidebar + tick logic | 20 min |
| 05 Locations | Memory + mini-list | 15 min |
| 06 NPCs | Encounter system + popup | 20 min |
| 07 Crafting | Hint system | 10 min |
| 08 Audio | Howler setup | 20 min |
| 09 Timer | Session end state | 15 min |
| 10 Polish | Visual touches | 20 min |
| **Total** | | **~2.5 hours** |

Audio (08) is the most likely to need manual tweaking — 
source your own ambient loops from freesound.org or pixabay, 
anything licensed CC0.

---

## AFTER THE SESSION

Your final seed format will look like this:
```json
{
  "world": {
    "character": { "name": "Marc", "hp": 67, "maxHp": 100, "stamina": 55, "wounds": [...] },
    "inventory": ["crowbar", "bandage", "torch"],
    "location": { "name": "...", "description": "...", "exits": [...] },
    "resources": { "food": 2, "water": 1, "meds": 1, "fuel": 0 },
    "threats": [],
    "noiseLevel": 2,
    "visitedLocations": [...],
    "knownNPCs": [...],
    "sessionStats": {...},
    "turn": 14,
    "timeOfDay": "dusk",
    "sessionGoal": "reach Les Eyzies camp",
    "worldFacts": [...]
  }
}
```

Drop that JSON back into the game on next launch → 
Oracle has full context → 30-minute session resumes exactly where you left off.
