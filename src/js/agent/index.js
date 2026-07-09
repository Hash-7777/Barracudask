// ==============================================================
// agent/index.js — The fish specialist (LLM transport & orchestration)
//
// Talks to whichever provider is configured (registry in
// data/providers.js), grounds it with the system prompt and parses its
// globe actions (agent/prompt.js → HR.agentProtocol), and logs measured
// token usage to the HashMeter ecosystem. Keys live in localStorage and
// each provider is fetched directly (CSP-allowlisted).
//
// With no provider configured, ask() falls back to a local keyword
// match against the curated set so the globe still responds on first run.
//
// Public surface (unchanged for consumers app.js / chat.js / settings.js):
//   PROVIDERS, PROVIDER_ORDER, ask, listModels, extractActions, resolveActive
// ==============================================================

window.HR = window.HR || {};

HR.agent = (function () {
  "use strict";

  const PROVIDERS = HR.PROVIDERS;
  const PROVIDER_ORDER = HR.PROVIDER_ORDER;

  // ── Provider dispatch ──────────────────────────────────────────
  async function callOpenAICompatible(p, model, key, messages) {
    const res = await fetch(`${p.base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        ...(p.keyName === "openRouterKey"
          ? { "HTTP-Referer": "https://barracudask.app", "X-Title": "Barracudask" }
          : {}),
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 1200 }),
    });
    if (!res.ok) throw new Error(`${p.label} error ${res.status}: ${await safeText(res)}`);
    const data = await res.json();
    return {
      text: data.choices?.[0]?.message?.content || "",
      usage: {
        input: data.usage?.prompt_tokens || 0,
        output: data.usage?.completion_tokens || 0,
      },
    };
  }

  async function callAnthropic(p, model, key, messages) {
    const sys = messages.find((m) => m.role === "system");
    const turns = messages.filter((m) => m.role !== "system");
    const res = await fetch(`${p.base}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1200,
        system: sys ? sys.content : undefined,
        messages: turns.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    if (!res.ok) throw new Error(`Anthropic error ${res.status}: ${await safeText(res)}`);
    const data = await res.json();
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    return {
      text,
      usage: { input: data.usage?.input_tokens || 0, output: data.usage?.output_tokens || 0 },
    };
  }

  async function callGemini(p, model, key, messages) {
    const sys = messages.find((m) => m.role === "system");
    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: sys ? { parts: [{ text: sys.content }] } : undefined,
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 1200 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini error ${res.status}: ${await safeText(res)}`);
    const data = await res.json();
    const text = (data.candidates?.[0]?.content?.parts || [])
      .map((x) => x.text || "")
      .join("");
    return {
      text,
      usage: {
        input: data.usageMetadata?.promptTokenCount || 0,
        output: data.usageMetadata?.candidatesTokenCount || 0,
      },
    };
  }

  async function callOllama(model, messages) {
    const host = (HR.state && HR.state.ollamaHost) || "http://127.0.0.1:11434";
    const res = await fetch(`${host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, stream: false, options: { temperature: 0.4 } }),
    });
    if (!res.ok) throw new Error(`Ollama error ${res.status}: ${await safeText(res)}`);
    const data = await res.json();
    return {
      text: data.message?.content || "",
      usage: {
        input: data.prompt_eval_count || 0,
        output: data.eval_count || 0,
      },
    };
  }

  async function safeText(res) {
    try { return (await res.text()).slice(0, 300); } catch { return ""; }
  }

  // ── Active provider/model from settings ─────────────────────────
  async function resolveActive() {
    const st = HR.state || {};
    const providerId = st.provider || "ollama";
    const p = PROVIDERS[providerId];
    if (!p) return null;
    const model = (st.model && st.model.trim()) || p.defaultModel;
    let key = null;
    if (p.keyName) key = await HR.keychain.retrieve(p.keyName);
    const usable = p.kind === "ollama" || !!key;
    return { providerId, p, model, key, usable };
  }

  // ── Local no-key fallback: keyword-match the curated set ────────
  function localAnswer(userText) {
    const fish = HR.findFish(userText);
    if (fish) {
      const m = fish.migration;
      const where = fish.hotspots.map((h) => h.name).join(", ");
      let text =
        `**${fish.common}** *(${fish.scientific})* — ${fish.summary}\n\n` +
        `**Where to catch:** ${where}.\n` +
        `**Best baits:** ${fish.angling.baits.join(", ")} · ${fish.angling.methods.join(", ")}.\n`;
      if (m.migratory) {
        text += `**Migration:** ${m.pattern}. ${m.note}` +
          (m.confidence === "estimated" ? " _(estimated route)_" : "") + "\n";
      } else {
        text += `**Migration:** ${m.note}\n`;
      }
      text += `\n_(Local mode — add an AI provider or start Ollama in Settings for full conversations.)_`;
      return { text, actions: [{ type: "showFish", id: fish.id }], model: "local" };
    }
    return {
      text:
        "I can show you fish on the globe, but I need a brain to chat freely. " +
        "Open **Settings** and either add an AI provider key (Groq, Gemini, and others) " +
        "or start **Ollama** locally for a fully offline specialist.\n\n" +
        "In the meantime, try typing a fish name like *bluefin tuna*, *European eel*, or *sockeye salmon*.",
      actions: [],
      model: "local",
    };
  }

  // ── Public: ask the specialist ─────────────────────────────────
  async function ask(userText, history = []) {
    const active = await resolveActive();
    if (!active || !active.usable) {
      return localAnswer(userText);
    }

    const messages = [
      { role: "system", content: HR.agentProtocol.systemPrompt() },
      ...history.slice(-8),
      { role: "user", content: userText },
    ];

    const { p, model, key } = active;
    let out;
    if (p.kind === "openai") out = await callOpenAICompatible(p, model, key, messages);
    else if (p.kind === "anthropic") out = await callAnthropic(p, model, key, messages);
    else if (p.kind === "gemini") out = await callGemini(p, model, key, messages);
    else if (p.kind === "ollama") out = await callOllama(model, messages);
    else throw new Error("Unknown provider kind");

    // Measured usage → HashMeter ecosystem log (metadata only).
    if (out.usage && (out.usage.input || out.usage.output)) {
      HR.usageLog.append({
        ts: new Date().toISOString(),
        model,
        input_tokens: out.usage.input,
        output_tokens: out.usage.output,
      });
    }

    const { clean, actions } = HR.agentProtocol.extractActions(out.text);
    return { text: clean || out.text, actions, model };
  }

  // Optional: pull live model list for a provider (Settings helper).
  async function listModels(providerId) {
    const p = PROVIDERS[providerId];
    if (!p || !p.modelsUrl) return [];
    const key = p.keyName ? await HR.keychain.retrieve(p.keyName) : null;
    try {
      const res = await fetch(p.modelsUrl, {
        headers: key ? { Authorization: `Bearer ${key}` } : {},
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.data || data.models || []).map((m) => m.id || m.name).filter(Boolean);
    } catch {
      return [];
    }
  }

  return {
    PROVIDERS,
    PROVIDER_ORDER,
    ask,
    listModels,
    extractActions: HR.agentProtocol.extractActions,
    resolveActive,
  };
})();
