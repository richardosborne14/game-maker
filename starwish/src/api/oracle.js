const ANTHROPIC_URL = "/api/anthropic/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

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
      max_tokens: 1400,
      system: systemPrompt,
      messages,
    }),
  });

  const rawText = await res.text();
  let envelope;
  try {
    envelope = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${res.status} — non-JSON: ${rawText.slice(0, 200)}`);
  }

  if (!res.ok || envelope.error) {
    throw new Error(
      `API ${res.status} — ${envelope.error?.message || envelope.error?.type || "unknown error"}`
    );
  }

  const oracleRaw = envelope.content?.find((b) => b.type === "text")?.text || "";
  if (!oracleRaw) throw new Error("Empty Oracle response");

  const match = oracleRaw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No JSON in Oracle response: " + oracleRaw.slice(0, 120));

  let parsed;
  try {
    parsed = JSON.parse(match[0]);
  } catch (e) {
    throw new Error("JSON parse failed: " + e.message);
  }

  return { parsed, rawMessage: oracleRaw };
}

/**
 * Build the compressed user message the Oracle receives each turn.
 */
export function buildUserMessage(world, action) {
  const stats = world.stats;
  const p = world.protagonist;
  const li = world.loveInterest;
  const bf = world.bestFriend;

  const charDesc =
    `protagonist:${p?.name || "heroine"}(${p?.personality || "kind"}) ` +
    `loveInterest:${li?.name || "the prince"}(${li?.personality || "gentle"}) ` +
    `bestFriend:${bf?.name || "friend"}(${bf?.personality || "spirited"})`;

  return (
    `CHAPTER:${world.chapter} BEAT:${world.storyBeat} TURN:${world.turn} ` +
    `LOC:${world.location?.name} TIME:${world.timeOfDay} ` +
    `heart:${stats.heart} bond:${stats.bond} courage:${stats.courage} mystery:${stats.mystery} ` +
    `${charDesc} ` +
    `goal:"${world.sessionGoal}" ` +
    `PLAYER ACTION: ${action}`
  );
}
