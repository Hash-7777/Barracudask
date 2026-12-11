// ==============================================================
// agent/index.js — The fish specialist's run
//
// One question becomes a run of steps: the model reads the conversation
// and the tool list (agent/tools.js), calls tools, sees their results, and
// answers when it has what it needs. Around it:
//
//   • Stop — every request takes the run's AbortSignal.
//   • Step limit — at most MAX_STEPS model turns; the last one is told to
//     answer from what it has.
//   • Failover — a provider that is down, rate-limited or refuses the key
//     hands the question to the next provider that has a key, and the reply
//     says which one answered.
//   • Current models — unless one is set in Settings, the model is picked
//     from the provider's live list (agent/models.js) and picked again when
//     the provider says it is gone.
//   • Models without tool calling — retried at once with the text protocol
//     (agent/prompt.js), and remembered, so the next question goes straight
//     there.
//   • No provider at all — a local answer from the atlas and live records.
//
// Measured token usage is appended to ~/.barracudask/usage.jsonl
// (metadata only: time, model, token counts).
// ==============================================================

window.HR = window.HR || {};

HR.agent = (function () {
  "use strict";

  const PROVIDERS = HR.PROVIDERS;
  const PROVIDER_ORDER = HR.PROVIDER_ORDER;
  const MAX_STEPS = 7;
  const MAX_PROVIDERS = 3;
  const HISTORY_TURNS = 12;
  const NO_TOOLS_KEY = "hr_no_tools_v1";

  // ── Which providers can answer ─────────────────────────────────
  async function hasKey(id) {
    const p = PROVIDERS[id];
    if (!p) return false;
    if (p.kind === "ollama") return true;
    if (p.bridge && !HR.isTauri) return false;
    return !!(await HR.keychain.retrieve(p.keyName));
  }

  // The chosen provider first (when it can answer), then every other
  // provider with a key, in Settings order. Ollama joins only when chosen:
  // it is the one provider that needs no key, so it cannot be told apart
  // from "not set up" without a request.
  async function candidates() {
    const st = HR.state || {};
    const out = [];
    if (st.provider && st.provider !== "auto" && PROVIDERS[st.provider] && (await hasKey(st.provider))) out.push(st.provider);
    for (const id of PROVIDER_ORDER) {
      if (id === "ollama" || out.includes(id)) continue;
      if (await hasKey(id)) out.push(id);
    }
    return out;
  }

  async function resolveActive() {
    const list = await candidates();
    if (!list.length) return { usable: false };
    const providerId = list[0];
    const p = PROVIDERS[providerId];
    return { providerId, p, usable: true, key: p.keyName ? await HR.keychain.retrieve(p.keyName) : null };
  }

  // ── Models that cannot call tools ──────────────────────────────
  function noTools() {
    try { return new Set(JSON.parse(localStorage.getItem(NO_TOOLS_KEY) || "[]")); } catch { return new Set(); }
  }
  function markNoTools(providerId, model) {
    const s = noTools();
    s.add(`${providerId}:${model}`);
    try { localStorage.setItem(NO_TOOLS_KEY, JSON.stringify([...s].slice(-60))); } catch {}
  }

  function logUsage(model, usage) {
    if (usage && (usage.input || usage.output)) {
      HR.usageLog.append({
        ts: new Date().toISOString(), model,
        input_tokens: usage.input || 0, output_tokens: usage.output || 0,
      });
    }
  }

  // ── One provider's run ─────────────────────────────────────────
  async function runOn(providerId, userText, history, { signal, onStep }) {
    const p = PROVIDERS[providerId];
    const key = p.keyName ? await HR.keychain.retrieve(p.keyName) : null;
    let { model, pinned } = await HR.models.pick(providerId, p, key);
    let toolsMode = !noTools().has(`${providerId}:${model}`);
    let refreshedModel = false;
    let toolsRan = 0;

    const base = () => [
      { role: "system", content: HR.agentProtocol.systemPrompt({ tools: toolsMode }) },
      ...history.slice(-HISTORY_TURNS),
      { role: "user", content: userText },
    ];
    let messages = base();

    for (let step = 0; step < MAX_STEPS; step++) {
      if (signal.aborted) throw abortError();
      const last = step === MAX_STEPS - 1;
      if (last && toolsMode) {
        messages.push({ role: "user", content: "Answer now from the results above. Do not call any more tools." });
      }
      onStep({ kind: "thinking", label: step === 0 ? `Asking ${p.label}` : "Reading the results" });

      let out;
      try {
        out = await HR.transport.complete(p, model, key, messages, toolsMode ? HR.agentTools.DEFS : null, signal);
      } catch (e) {
        if (e && e.name === "AbortError") throw e;
        if (e.toolsUnsupported && toolsMode && toolsRan === 0) {
          markNoTools(providerId, model);
          toolsMode = false;
          messages = base();
          step--;
          continue;
        }
        if (e.modelMissing && !pinned && !refreshedModel) {
          HR.models.forget(providerId);
          const fresh = await HR.models.pick(providerId, p, key, { fresh: true });
          refreshedModel = true;
          if (fresh.model !== model) { model = fresh.model; step--; continue; }
        }
        throw e;
      }
      logUsage(model, out.usage);

      if (toolsMode && out.toolCalls.length && !last) {
        messages.push({ role: "assistant", content: out.text || "", toolCalls: out.toolCalls, raw: out.raw });
        for (const call of out.toolCalls) {
          if (signal.aborted) throw abortError();
          const step$ = onStep({ kind: "tool", name: call.name, label: HR.agentTools.describe(call.name, call.args) });
          const result = await HR.agentTools.run(call.name, call.args);
          toolsRan++;
          if (step$ && step$.done) step$.done(!result.error, result.error || "");
          messages.push({ role: "tool", toolCallId: call.id, name: call.name, content: HR.agentTools.serialise(result) });
        }
        continue;
      }

      // The answer. A model in text mode (or one that wrote the block
      // anyway) carries its globe actions in a trailing json block.
      const { clean, actions } = HR.agentProtocol.extractActions(out.text || "");
      if (actions.length) await HR.app.runActions(actions);
      return {
        text: clean || "I looked, but have nothing to add beyond what is on the globe.",
        model, provider: providerId, providerLabel: p.label, tools: toolsRan, toolsMode,
      };
    }
    return { text: "I ran out of steps before finishing. Ask again with a narrower question.", model, provider: providerId, providerLabel: p.label, tools: toolsRan, toolsMode };
  }

  function abortError() {
    const e = new Error("Stopped");
    e.name = "AbortError";
    return e;
  }

  // ── Local answer: no provider set up ───────────────────────────
  const FILLER = /\b(tell me about|show me|where (do|can) i (catch|find)|how (does|do)|what is|what's|the|a|an|fish(ing)?|migration|route|live|lives|about|please|me)\b/gi;
  async function localAnswer(userText, { onStep }) {
    // The whole message, then the words left once the filler is gone.
    const term = userText.replace(FILLER, " ").replace(/[?!.,]/g, " ").replace(/\s+/g, " ").trim();
    const guess = HR.findFish(userText) || (term && HR.findFish(term));
    if (guess) {
      onStep({ kind: "tool", name: "show_fish", label: `Showing ${guess.common}` }).done(true);
      HR.app.selectFish(guess.id, { quiet: true });
      const m = guess.migration;
      let text =
        `**${guess.common}** (*${guess.scientific}*). ${guess.summary}\n\n` +
        `**Where to catch:** ${guess.hotspots.map((h) => h.name).join(", ")}.\n` +
        `**Baits:** ${guess.angling.baits.join(", ")}. **Methods:** ${guess.angling.methods.join(", ")}.\n` +
        `**Migration:** ${m.migratory ? m.pattern + ". " : ""}${m.note}${m.confidence === "estimated" ? " (approximate route)" : ""}`;
      text += "\n\n_Local mode: add a provider key in Settings, or run Ollama, for full conversations._";
      return { text, model: "local" };
    }
    if (HR.sources.online() && term && term.split(" ").length <= 4) {
      const s = onStep({ kind: "tool", name: "lookup_species", label: `Looking up live records for ${term}` });
      const p = await HR.app.lookupSpecies(term, { quiet: true });
      s.done(!!p, p ? "" : "not found");
      if (p) {
        return {
          text: `**${p.common || p.scientific}** (*${p.scientific}*): ${p.totalRecords.toLocaleString()} records worldwide, shown on the globe. Details are in the left panel.\n\n_Local mode: add a provider key in Settings, or run Ollama, for full conversations._`,
          model: "local",
        };
      }
    }
    return {
      text:
        "I can show any fish on the globe, but to talk freely I need a model. Open **Settings** and add a key for a provider (several have free tiers), or run **Ollama** for a fully offline specialist.\n\n" +
        "Meanwhile, type a fish name, like *great barracuda*, *bluefin tuna* or *European eel*.",
      model: "local",
    };
  }

  // ── Public: ask the specialist ─────────────────────────────────
  // history: earlier turns as [{ role: "user" | "assistant", content }],
  // NOT including userText. onStep({ kind, name, label }) returns a handle
  // with done(ok, note).
  async function ask(userText, history = [], { signal, onStep = () => ({ done() {} }) } = {}) {
    signal = signal || new AbortController().signal;
    const step = (s) => onStep(s) || { done() {} };
    const list = await candidates();
    if (!list.length) return localAnswer(userText, { onStep: step });

    const failed = [];
    for (const providerId of list.slice(0, MAX_PROVIDERS)) {
      try {
        const reply = await runOn(providerId, userText, history, { signal, onStep: step });
        reply.failedOver = failed;
        return reply;
      } catch (e) {
        if (e && e.name === "AbortError") throw e;
        failed.push({ provider: PROVIDERS[providerId].label, error: e.message || String(e) });
        if (!e.retryable && !e.modelMissing) break;
        step({ kind: "notice", label: `${PROVIDERS[providerId].label} did not answer, trying the next provider` }).done(false);
      }
    }
    const err = new Error(failed.map((f) => f.error).join("\n"));
    err.failed = failed;
    throw err;
  }

  async function listModels(providerId) {
    const p = PROVIDERS[providerId];
    if (!p) return [];
    const key = p.keyName ? await HR.keychain.retrieve(p.keyName) : null;
    if (p.keyName && !key) return [];
    return HR.transport.listModels(p, key);
  }

  // A one-line test from Settings: does this provider answer with this key?
  async function test(providerId) {
    const p = PROVIDERS[providerId];
    const key = p.keyName ? await HR.keychain.retrieve(p.keyName) : null;
    if (p.keyName && !key) return { ok: false, message: "No key saved yet." };
    const { model } = await HR.models.pick(providerId, p, key, { fresh: true });
    try {
      const out = await HR.transport.complete(p, model, key, [{ role: "user", content: "Reply with the single word: ready" }], null, new AbortController().signal);
      return { ok: true, message: `Answered on ${model}${out.text ? ": " + out.text.trim().slice(0, 30) : ""}` };
    } catch (e) {
      return { ok: false, message: e.message };
    }
  }

  return {
    PROVIDERS, PROVIDER_ORDER, ask, listModels, resolveActive, test,
    extractActions: HR.agentProtocol.extractActions,
  };
})();
