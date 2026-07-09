// ==============================================================
// agent.js — The fish specialist (LLM integration)
//
// Multi-provider, mirroring HashCortx: keys in localStorage, direct
// fetch to each provider, CSP-allowlisted. Kinds:
//   • openai   — OpenAI-compatible /chat/completions (Groq, OpenRouter,
//                Cerebras, SambaNova, Together, Mistral, DeepSeek, OpenAI)
//   • anthropic— /v1/messages (browser-direct header)
//   • gemini   — generativeLanguage :generateContent
//   • ollama   — local /api/chat (offline)
//
// The agent is GROUNDED on the curated fish directory and must end
// every reply with a fenced ```json { "actions": [...] } ``` block
// telling the globe what to do (fly, draw a migration route, look up
// a live species…). app.js executes those actions.
//
// With no provider configured, ask() falls back to a local keyword
// match so the globe still responds on first run.
// ==============================================================

window.HR = window.HR || {};

HR.agent = (function () {
  "use strict";

  const PROVIDERS = {
    ollama: {
      label: "Ollama (local, offline)",
      kind: "ollama",
      keyName: null,
      defaultModel: "llama3.1",
    },
    groq: {
      label: "Groq",
      kind: "openai",
      keyName: "groqKey",
      base: "https://api.groq.com/openai/v1",
      modelsUrl: "https://api.groq.com/openai/v1/models",
      defaultModel: "llama-3.3-70b-versatile",
    },
    gemini: {
      label: "Google Gemini",
      kind: "gemini",
      keyName: "geminiKey",
      defaultModel: "gemini-2.0-flash",
    },
    openrouter: {
      label: "OpenRouter",
      kind: "openai",
      keyName: "openRouterKey",
      base: "https://openrouter.ai/api/v1",
      modelsUrl: "https://openrouter.ai/api/v1/models",
      defaultModel: "meta-llama/llama-3.3-70b-instruct",
    },
    cerebras: {
      label: "Cerebras",
      kind: "openai",
      keyName: "cerebrasKey",
      base: "https://api.cerebras.ai/v1",
      modelsUrl: "https://api.cerebras.ai/v1/models",
      defaultModel: "llama-3.3-70b",
    },
    sambanova: {
      label: "SambaNova",
      kind: "openai",
      keyName: "sambaKey",
      base: "https://api.sambanova.ai/v1",
      modelsUrl: "https://api.sambanova.ai/v1/models",
      defaultModel: "Meta-Llama-3.3-70B-Instruct",
    },
    together: {
      label: "Together",
      kind: "openai",
      keyName: "togetherKey",
      base: "https://api.together.xyz/v1",
      defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    },
    mistral: {
      label: "Mistral",
      kind: "openai",
      keyName: "mistralKey",
      base: "https://api.mistral.ai/v1",
      defaultModel: "mistral-small-latest",
    },
    deepseek: {
      label: "DeepSeek",
      kind: "openai",
      keyName: "deepseekKey",
      base: "https://api.deepseek.com/v1",
      defaultModel: "deepseek-chat",
    },
    openai: {
      label: "OpenAI",
      kind: "openai",
      keyName: "openaiKey",
      base: "https://api.openai.com/v1",
      modelsUrl: "https://api.openai.com/v1/models",
      defaultModel: "gpt-4o-mini",
    },
    anthropic: {
      label: "Anthropic Claude",
      kind: "anthropic",
      keyName: "anthropicKey",
      base: "https://api.anthropic.com/v1",
      defaultModel: "claude-3-5-haiku-latest",
    },
    moonshot: {
      label: "Moonshot / Kimi",
      kind: "openai",
      keyName: "moonshotKey",
      base: "https://api.moonshot.ai/v1",
      modelsUrl: "https://api.moonshot.ai/v1/models",
      defaultModel: "moonshot-v1-8k",
    },
    nvidia: {
      label: "NVIDIA NIM",
      kind: "openai",
      keyName: "nvidiaKey",
      base: "https://integrate.api.nvidia.com/v1",
      modelsUrl: "https://integrate.api.nvidia.com/v1/models",
      defaultModel: "meta/llama-3.3-70b-instruct",
    },
  };

  const PROVIDER_ORDER = [
    "ollama", "groq", "gemini", "openrouter", "cerebras",
    "sambanova", "together", "mistral", "deepseek", "openai",
    "anthropic", "moonshot", "nvidia",
  ];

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
      { role: "system", content: systemPrompt() },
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

    const { clean, actions } = extractActions(out.text);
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
    extractActions,
    resolveActive,
  };
})();
