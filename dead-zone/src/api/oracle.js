// Route through Vite dev proxy → no CORS issues from browser
const ANTHROPIC_URL = "/api/anthropic/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

/**
 * Call the Oracle (Claude) with the current system prompt + message history.
 * Returns the parsed Oracle JSON object, or throws on failure.
 */
export async function callOracle(systemPrompt, messages) {
  const key = import.meta.env.VITE_ANTHROPIC_KEY;
  if (!key || key === "sk-ant-PASTE_YOUR_KEY_HERE") {
    throw new Error("VITE_ANTHROPIC_KEY not set in .env");
  }

  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1200,
      system: systemPrompt,
      messages,
    }),
  });

  const rawText = await res.text();
  let envelope;
  try {
    envelope = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${res.status} — non-JSON response: ${rawText.slice(0, 200)}`);
  }

  if (!res.ok || envelope.error) {
    throw new Error(
      `API ${res.status} — ${envelope.error?.message || envelope.error?.type || "unknown error"}`
    );
  }

  const oracleRaw = envelope.content?.find((b) => b.type === "text")?.text || "";
  if (!oracleRaw) throw new Error("Empty Oracle response");

  // Extract the JSON block (handles leading prose if Oracle misbehaves)
  const match = oracleRaw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No JSON block in Oracle response: " + oracleRaw.slice(0, 120));

  let parsed;
  try {
    parsed = JSON.parse(match[0]);
  } catch (e) {
    throw new Error("JSON parse failed: " + e.message);
  }

  return { parsed, rawMessage: oracleRaw };
}

/**
 * Build the user message content string from world state + player action.
 */
export function buildUserMessage(world, action) {
  const w = world.character;
  const woundStr = w.wounds?.length
    ? w.wounds.map((wnd) => `${wnd.type}(sev:${wnd.severity},turn:${wnd.turnsActive})`).join(";")
    : "none";
  const locStr = `${world.location.name}`;
  const threatStr = world.threats.length ? world.threats.join(";") : "none";
  const locHistory = world.visitedLocations?.length
    ? world.visitedLocations.slice(-4).map((l) => `${l.name}(${l.status})`).join(",")
    : "none";

  return (
    `HP:${w.hp}/${w.maxHp} STA:${w.stamina} ` +
    `LOC:${locStr} ` +
    `INV:${world.inventory.join("|")} ` +
    `food:${world.resources.food} water:${world.resources.water} meds:${world.resources.meds} fuel:${world.resources.fuel} ` +
    `threats:${threatStr} noise:${world.noiseLevel} ` +
    `wounds:${woundStr} ` +
    `visited:${locHistory} ` +
    `turn:${world.turn} time:${world.timeOfDay}\n` +
    `PLAYER ACTION: ${action}`
  );
}
