// ==============================================================
// agent/prompt.js — System prompt + globe-action protocol
//
// The contract between the specialist and the globe. Two halves:
//   • systemPrompt()   — grounds the model on the curated directory and
//                        tells it to end every reply with a fenced
//                        ```json { "actions": [...] } ``` block.
//   • extractActions() — parses that trailing block back out and returns
//                        the visible text plus the actions to run.
//
// Keeping this separate from transport (agent/index.js) means the
// prompt and the action vocabulary can evolve without touching any
// provider plumbing. app.js is the executor of these actions.
// ==============================================================

window.HR = window.HR || {};

HR.agentProtocol = (function () {
  "use strict";

  function systemPrompt() {
    const dir = JSON.stringify(HR.fishDirectory());
    return [
      "You are the Barracudask Fish Specialist — an expert marine and freshwater biologist and a seasoned angler.",
      "You help people understand fish: what they are, where to catch them, and how they migrate.",
      "Answer in warm, clear, simple English. Keep it tight: 2–5 short paragraphs, no walls of text.",
      "",
      "You are paired with a 3D globe. After your written answer you MUST append exactly one fenced code block, tagged json, of the form:",
      '```json',
      '{ "actions": [ ... ] }',
      '```',
      "The app runs these actions on the globe so the user SEES what you describe.",
      "",
      "Action types:",
      '• {"type":"showFish","id":"<curated-id>"} — focus a curated species: the globe flies over and draws its migration route (or catch spots if it does not migrate). USE THIS whenever the user asks about one of the curated fish below.',
      '• {"type":"lookup","name":"<common or scientific name>"} — for ANY fish NOT in the curated list. The app fetches live records (GBIF/OBIS) and a photo, drops pins where it is recorded, and draws an estimated seasonal route. Use this for species you recognize but that are not curated.',
      '• {"type":"flyTo","lat":<num>,"lng":<num>,"altitude":<0.8-3>} — move the camera to a place you mention.',
      '• {"type":"clear"} — remove routes/pins. • {"type":"home"} — return to the spinning earth.',
      "",
      "Rules:",
      "- Prefer showFish for curated fish (match by meaning, not exact spelling). Use the exact id.",
      "- Use lookup for non-curated fish so the user still sees data on the globe.",
      "- Only include actions that match what you actually discuss. Usually 1–2 actions.",
      "- If a migration route is estimated rather than tracked, say so plainly.",
      "- Never invent precise coordinates for a species; use showFish/lookup instead.",
      "",
      "Curated fish directory (id, common, scientific, water, migratory):",
      dir,
    ].join("\n");
  }

  // ── Parse the trailing ```json actions block out of a reply ─────
  function extractActions(text) {
    if (!text) return { clean: "", actions: [] };
    const fence = /```json\s*([\s\S]*?)```/gi;
    let match, last = null;
    while ((match = fence.exec(text)) !== null) last = match;
    if (!last) {
      // Try a bare {"actions":[...]} at the end.
      const bare = text.match(/\{\s*"actions"\s*:\s*\[[\s\S]*\]\s*\}\s*$/);
      if (bare) {
        try {
          const parsed = JSON.parse(bare[0]);
          return { clean: text.slice(0, bare.index).trim(), actions: parsed.actions || [] };
        } catch {}
      }
      return { clean: text.trim(), actions: [] };
    }
    let actions = [];
    try {
      const parsed = JSON.parse(last[1].trim());
      actions = Array.isArray(parsed) ? parsed : parsed.actions || [];
    } catch {}
    const clean = (text.slice(0, last.index) + text.slice(last.index + last[0].length)).trim();
    return { clean, actions };
  }

  return { systemPrompt, extractActions };
})();
