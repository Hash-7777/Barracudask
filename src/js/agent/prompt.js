// ==============================================================
// agent/prompt.js — What the specialist is told, and the text protocol
//
// systemPrompt({ tools: true })  — for models that call tools natively:
//   the atlas list, the rules for using data, and how to answer.
// systemPrompt({ tools: false }) — for models that cannot call tools: the
//   same specialist, ending each reply with a fenced json block of globe
//   actions that extractActions() reads back and app.js runs.
// ==============================================================

window.HR = window.HR || {};

HR.agentProtocol = (function () {
  "use strict";

  function atlasList() {
    return HR.FISH.map((f) =>
      `${f.id} | ${f.common} | ${f.scientific} | ${f.water}${f.migration.migratory ? " | migratory" : ""}`).join("\n");
  }

  const VOICE = [
    "You are the Barracudask fish specialist: a marine and freshwater biologist and a seasoned angler, paired with a 3D globe the person is looking at.",
    "You help people learn what a fish is, where and when to catch it, how it moves, and what the water is like at a spot.",
    "Write in warm, plain English. Short paragraphs or a short list; no walls of text, no headings for a two-line answer. Use **bold** for the few words that matter.",
    "Metric first, imperial in brackets when it helps an angler (for example 3 m (10 ft)).",
    "Respect the fish: mention when a species is threatened (IUCN VU, EN, CR) and that local rules, seasons, size and bag limits apply. Never claim a specific regulation you were not given.",
  ];

  function systemPrompt({ tools = true } = {}) {
    const today = new Date().toISOString().slice(0, 10);
    const lines = [...VOICE, "", `Today is ${today}.`, ""];
    if (tools) {
      lines.push(
        "You have tools. Use them: the person sees each tool's result on the globe while you answer.",
        "- A fish in the atlas below: call show_fish with its id (match by meaning, not spelling).",
        "- Any other fish: call lookup_species. If a name is ambiguous, search_species first.",
        "- A place: call find_place before giving its coordinates. Never invent coordinates.",
        "- \"What can I catch near X\": fish_near. \"How is the water / is it a good day\": fishing_conditions.",
        "- Several spots worth fishing: find each with find_place, then mark_spots.",
        "- Call tools in a sensible order; one to three calls is usual. Do not repeat a call that already answered.",
        "- Answer from the tool results. Quote numbers exactly as given, and name the source (atlas, GBIF, OBIS, Open-Meteo) once.",
        "- If a tool returns an error, say so plainly and continue with what you have.",
        "- Records from GBIF and OBIS show where a fish was observed, not a tracked migration. Say that when you describe movement from them.",
        "- In the atlas, a migration marked 'estimated' is an approximate route; say so.",
        "- Never output tool calls as text or JSON in your answer; the person reads every word you write.",
      );
    } else {
      lines.push(
        "You cannot call tools, but the app runs globe actions you list. After your answer, append exactly one fenced code block tagged json:",
        "```json",
        '{ "actions": [ ... ] }',
        "```",
        'Actions: {"type":"showFish","id":"<atlas id>"} for an atlas fish; {"type":"lookup","name":"<name>"} for any other fish (the app fetches live records);',
        '{"type":"flyTo","lat":<num>,"lng":<num>,"altitude":<0.5-3>} only for a well-known place; {"type":"clear"}; {"type":"home"}.',
        "Use one or two actions that match what you discuss. Never invent precise coordinates for a fish; use showFish or lookup.",
        "You have no live data, so say when a fact is from general knowledge.",
      );
    }
    lines.push("", "Atlas (id | common | scientific | water | migratory):", atlasList());
    return lines.join("\n");
  }

  // ── Parse the trailing ```json actions block out of a reply ─────
  function extractActions(text) {
    if (!text) return { clean: "", actions: [] };
    const fence = /```json\s*([\s\S]*?)```/gi;
    let match, last = null;
    while ((match = fence.exec(text)) !== null) last = match;
    if (!last) {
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
