# Star Wish — Feature Update Pack

Six additions in this drop:

1. **Richer character creation** — accessories, free-text fields beside every pill list, expanded options
2. **Story Planner** — new phase between character creation and play. Theme cards, mood picker, optional wish, "surprise me" option
3. **Google TTS narration** — colourful female narrator reads the story; per-line speaker buttons + auto-narrate toggle
4. **Pose-aware portraits** — characters change expression by story stage; same Gemini seed = same character, just different mood
5. **Story plan** — Oracle generates a 4-chapter outline on turn 1 and follows it; story can't loop forever
6. **Memory & anti-repetition** — established facts, recent beats, and used-suggestions tracking — Oracle won't repeat itself

---

## File map

Drag the entire `src/` folder into your repo and let your editor merge. Every file is a drop-in replacement for the same path in your existing project (or a brand-new file).

| File | What changed | New / replace |
|---|---|---|
| `src/state/characterLibrary.js` | Adds accessories + free-text notes + multi-pose portraits map | Replace |
| `src/state/baseWorld.js` | Adds `storyPlan`, `storyMemory`, `recentBeats`, `usedSuggestions`, `theme`, `mood`, per-character `currentPose` | Replace |
| `src/api/imageGen.js` | Adds `generatePosePortrait(char, pose)` — same seed, different expression | Replace |
| `src/api/tts.js` | Google Cloud TTS wrapper, Web Speech fallback | **NEW** |
| `src/components/CharacterCreator.jsx` | Adds free-text inputs next to every pill row, accessory chooser, "describe your own" everywhere | Replace |
| `src/components/StoryPlanner.jsx` | Theme cards, mood picker, wish field, "surprise me" | **NEW** |
| `src/components/ScenePanel.jsx` | Reads `world.poses` and swaps each character's portrait by pose | Replace |
| `src/prompts/oracleSystem.js` | Big rewrite — story plan, memory, pose selection, anti-repetition rules | Replace |
| `src/App.jsx` | New `"plan"` phase, TTS hook, lazy pose generation, theme/mood wiring | Replace |

---

## New env var

Add to `.env`:

```
VITE_GOOGLE_TTS_KEY=AIza...
```

Get a key from [Google Cloud Console](https://console.cloud.google.com/) → enable **Cloud Text-to-Speech API** → create an API key. The Neural2 voices are about $16 per million characters — a 20-turn session is ~10k characters, so a few cents.

If you skip this, narration still works via the browser's Web Speech API (free, lower quality, varies by OS).

### Optional Vite proxy

Google's TTS endpoint allows direct CORS calls with API-key auth, so no proxy is required. If you want to mirror your existing pattern anyway, add this to `vite.config.js`:

```js
'/api/google-tts': {
  target: 'https://texttospeech.googleapis.com',
  changeOrigin: true,
  rewrite: (path) => path.replace(/^\/api\/google-tts/, ''),
},
```

…and flip the constant `USE_PROXY` at the top of `src/api/tts.js` to `true`.

---

## Phase flow

```
setup → create → plan → playing → ending
                  ▲       ▲
                  │       └─ NEW: Oracle generates `storyPlan` on turn 1
                  └─ NEW: theme/mood/wish picker
```

---

## Testing each feature

**1. Better character creation** — Open the creator. You should now see a small text input next to every pill row ("describe your own…"). Try typing "wears a tiny silver fox-shaped pin" in the accessories field for the heroine, or type a personality like "tells silly jokes when nervous". The portrait gen should pick this up.

**2. Story planner** — After hitting "Begin the Story" in the creator, you land on a new screen with six theme cards. Tap one (or the dice button to randomise), pick a mood, optionally type a wish, then continue.

**3. TTS narration** — When the first scene appears there's a small `🔊 Auto-narrate` toggle in the header. Switch it on and every new narration plays out loud. Each story bubble also has a small speaker button to replay just that line. The voice is `en-GB-Neural2-C` by default — change `DEFAULT_VOICE` in `tts.js` if you want a different one.

**4. Pose changes** — As the story progresses, watch the prince's expression on big emotional turns (e.g. when his secret comes out). The character keeps the same face/hair/outfit but switches between neutral / happy / surprised / sad / determined / embarrassed / thoughtful / delighted. Pose generations happen lazily (first time a pose is needed) and get cached on the character object — so the second time the same pose is selected it's instant.

**5. Story plan** — Open the seed JSON after turn 1. You'll see `world.storyPlan` with `chapter1Beats`, `chapter2Beats`, `chapter3Beats`, `chapter4Beats`, plus a `logline` and `motifs`. Oracle is told to follow these beats and treat each chapter as having ~5 beats max — it can't get stuck in a loop.

**6. Memory & anti-repetition** — `world.storyMemory` accumulates as Oracle establishes facts ("the prince's locket plays a melody from his mother", etc.). `world.recentBeats` keeps the last five narrative summaries — Oracle is told not to repeat them. `world.usedSuggestions` keeps the last 12 suggestions offered, so the same idea won't come up again.

---

## A few notes

- **Don't break existing saves.** All new fields use safe defaults; loading an old seed should still work — the `storyPlan` will just be `null` and Oracle will rebuild one on the next turn.
- **Image budget.** Pose gen is 1 Gemini call per *new* pose per character — at most 8 per character per session. Combined with scene gen, expect ~20-40 image calls per session. The free Gemini tier (1500/day) covers this comfortably.
- **The kids will love the "surprise me" dice on the Story Planner.** That's the escape hatch from "ummmm I dunno".
- **British female narrator.** I picked `en-GB-Neural2-C` because it's the warmest storyteller voice in the Google catalog. Try `en-GB-Neural2-A` for slightly more reserved, or `en-US-Neural2-F` for an American storybook feel.

Have fun! Yell if anything blows up.
