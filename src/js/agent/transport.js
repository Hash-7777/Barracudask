// ==============================================================
// agent/transport.js — One request to one provider, with tools
//
// Every provider wants the same conversation described differently: tools
// as a function list or as functionDeclarations, tool results as their own
// role or as blocks in a user turn. These are the translations, so the
// agent loop (agent/index.js) works with one neutral shape:
//
//   { role: "system" | "user", content }
//   { role: "assistant", content, toolCalls: [{ id, name, args }], raw? }
//   { role: "tool", toolCallId, name, content }
//
// complete() returns { text, toolCalls, raw, usage }. A mistake here does
// not throw: it makes a request the provider accepts and answers badly (a
// model that never calls a tool), so the shapes are checked by
// scripts/checks/agent.mjs.
//
// Errors carry what the loop needs to decide what to do next:
//   status, retryable (try another provider), toolsUnsupported (retry the
//   same model with the text protocol), modelMissing (pick a current model).
// ==============================================================

window.HR = window.HR || {};

HR.transport = (function () {
  "use strict";

  const MAX_TOKENS = 1500;
  const TEMPERATURE = 0.3;

  // ── Errors ─────────────────────────────────────────────────────
  function providerError(label, status, body) {
    const text = String(body || "").slice(0, 400);
    const e = new Error(`${label} ${status ? "error " + status : "could not be reached"}${text ? ": " + text : ""}`);
    e.status = status || 0;
    const low = text.toLowerCase();
    e.toolsUnsupported =
      /does not support tools|tool(s)? (is|are) not supported|tool use is not supported|function calling is not (enabled|supported)|tool_choice|unsupported.*tools|tools.*unsupported/.test(low);
    e.modelMissing = status === 404 ||
      /model.*(not found|does not exist|not exist|decommissioned|deprecated|no longer|unknown|invalid|not available)|no such model|unknown model|model_not_found/.test(low);
    e.badKey = status === 401 || status === 403;
    e.retryable = !status || status === 408 || status === 409 || status === 429 || status >= 500 || e.badKey;
    return e;
  }

  // ── HTTP ───────────────────────────────────────────────────────
  // Sends to the page-reachable base(s) or, for a bridged provider, through
  // the app. Returns parsed JSON or throws a providerError.
  async function request(p, { path, method = "POST", headers = {}, body, signal, key, route = "chat" }) {
    if (p.bridge) {
      if (!HR.isTauri) throw providerError(p.label, 0, "this provider works in the desktop app only");
      const res = await HR.invoke("provider_bridge", {
        provider: p.bridge,
        route,
        key: key || "",
        body: body == null ? null : JSON.stringify(body),
      });
      if (signal && signal.aborted) throw abortError();
      if (res.status < 200 || res.status >= 300) throw providerError(p.label, res.status, res.body);
      try { return JSON.parse(res.body); } catch { throw providerError(p.label, res.status, "the reply was not JSON"); }
    }
    const bases = p.bases || [p.base];
    let last = null;
    for (const base of bases) {
      let res;
      try {
        res = await fetch(base + path, {
          method,
          signal,
          headers: { ...(body != null ? { "Content-Type": "application/json" } : {}), ...headers },
          body: body == null ? undefined : JSON.stringify(body),
        });
      } catch (err) {
        if (err && err.name === "AbortError") throw err;
        last = providerError(p.label, 0, err && err.message);
        continue;
      }
      if (res.ok) return res.json();
      last = providerError(p.label, res.status, await res.text().catch(() => ""));
      // A second account system: only a refusal of the key moves on to it.
      if (!(bases.length > 1 && last.badKey)) break;
    }
    throw last;
  }

  function abortError() {
    const e = new Error("Stopped");
    e.name = "AbortError";
    return e;
  }

  // Reasoning models refuse a temperature and want max_completion_tokens.
  const isReasoningModel = (m) => /^(?:openai\/)?(?:o\d|gpt-5)/i.test(String(m || ""));

  const parseArgs = (a) => {
    if (a && typeof a === "object") return a;
    try { const v = JSON.parse(a || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
  };
  let idSeq = 0;
  const newId = () => `call_${Date.now().toString(36)}_${(idSeq++).toString(36)}`;

  // ── OpenAI-compatible ──────────────────────────────────────────
  function toOpenAI(messages) {
    return messages.map((m) => {
      if (m.role === "assistant" && m.toolCalls && m.toolCalls.length) {
        return {
          role: "assistant",
          content: m.content || null,
          tool_calls: m.toolCalls.map((c) => ({
            id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.args || {}) },
          })),
        };
      }
      if (m.role === "tool") return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
      return { role: m.role, content: m.content || "" };
    });
  }
  async function openai(p, model, key, messages, tools, signal) {
    const body = { model, messages: toOpenAI(messages) };
    if (isReasoningModel(model)) body.max_completion_tokens = MAX_TOKENS * 3;
    else { body.temperature = TEMPERATURE; body.max_tokens = MAX_TOKENS; }
    if (tools && tools.length) {
      body.tools = tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } }));
      body.tool_choice = "auto";
    }
    const data = await request(p, {
      path: "/chat/completions", body, signal, key,
      headers: { Authorization: `Bearer ${key}`, ...(p.headers || {}) },
    });
    const msg = (data.choices && data.choices[0] && data.choices[0].message) || {};
    return {
      text: msg.content || "",
      toolCalls: (msg.tool_calls || []).map((c) => ({
        id: c.id || newId(), name: c.function && c.function.name, args: parseArgs(c.function && c.function.arguments),
      })).filter((c) => c.name),
      usage: { input: (data.usage && data.usage.prompt_tokens) || 0, output: (data.usage && data.usage.completion_tokens) || 0 },
    };
  }

  // ── Anthropic ──────────────────────────────────────────────────
  function toAnthropic(messages) {
    const out = [];
    for (const m of messages) {
      if (m.role === "system") continue;
      if (m.role === "tool") {
        const block = { type: "tool_result", tool_use_id: m.toolCallId, content: m.content };
        const prev = out[out.length - 1];
        // Results of one turn's calls travel together in one user message.
        if (prev && prev.role === "user" && Array.isArray(prev.content) && prev.content.every((b) => b.type === "tool_result")) prev.content.push(block);
        else out.push({ role: "user", content: [block] });
        continue;
      }
      if (m.role === "assistant") {
        const content = [];
        if (m.content) content.push({ type: "text", text: m.content });
        for (const c of m.toolCalls || []) content.push({ type: "tool_use", id: c.id, name: c.name, input: c.args || {} });
        out.push({ role: "assistant", content: content.length ? content : [{ type: "text", text: "" }] });
        continue;
      }
      out.push({ role: "user", content: m.content || "" });
    }
    return out;
  }
  async function anthropic(p, model, key, messages, tools, signal) {
    const sys = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const body = { model, max_tokens: MAX_TOKENS, temperature: TEMPERATURE, messages: toAnthropic(messages) };
    if (sys) body.system = sys;
    if (tools && tools.length) body.tools = tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters }));
    const data = await request(p, {
      path: "/messages", body, signal, key,
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
    });
    const blocks = data.content || [];
    return {
      text: blocks.filter((b) => b.type === "text").map((b) => b.text).join(""),
      toolCalls: blocks.filter((b) => b.type === "tool_use").map((b) => ({ id: b.id || newId(), name: b.name, args: b.input || {} })),
      usage: { input: (data.usage && data.usage.input_tokens) || 0, output: (data.usage && data.usage.output_tokens) || 0 },
    };
  }

  // ── Gemini ─────────────────────────────────────────────────────
  // Gemini's newer models sign their function calls, and the signature has
  // to come back with the call, so the model's own parts are kept (raw) and
  // replayed as they were.
  function toGemini(messages) {
    const out = [];
    for (const m of messages) {
      if (m.role === "system") continue;
      if (m.role === "tool") {
        let response;
        try { response = { result: JSON.parse(m.content) }; } catch { response = { result: m.content }; }
        const part = { functionResponse: { name: m.name, response } };
        const prev = out[out.length - 1];
        if (prev && prev.role === "user" && prev.parts.every((x) => x.functionResponse)) prev.parts.push(part);
        else out.push({ role: "user", parts: [part] });
        continue;
      }
      if (m.role === "assistant") {
        if (m.raw && m.raw.gemini) { out.push({ role: "model", parts: m.raw.gemini }); continue; }
        const parts = [];
        if (m.content) parts.push({ text: m.content });
        for (const c of m.toolCalls || []) parts.push({ functionCall: { name: c.name, args: c.args || {} } });
        out.push({ role: "model", parts: parts.length ? parts : [{ text: "" }] });
        continue;
      }
      out.push({ role: "user", parts: [{ text: m.content || "" }] });
    }
    return out;
  }
  async function gemini(p, model, key, messages, tools, signal) {
    const sys = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const body = {
      contents: toGemini(messages),
      generationConfig: { temperature: TEMPERATURE, maxOutputTokens: MAX_TOKENS * 3 },
    };
    if (sys) body.systemInstruction = { parts: [{ text: sys }] };
    if (tools && tools.length) body.tools = [{ functionDeclarations: tools.map((t) => ({ name: t.name, description: t.description, parameters: t.parameters })) }];
    const data = await request(p, {
      path: `/models/${encodeURIComponent(model)}:generateContent`, body, signal, key,
      headers: { "x-goog-api-key": key },
    });
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    return {
      text: parts.filter((x) => typeof x.text === "string" && !x.thought).map((x) => x.text).join(""),
      toolCalls: parts.filter((x) => x.functionCall).map((x) => ({ id: x.functionCall.id || newId(), name: x.functionCall.name, args: x.functionCall.args || {} })),
      raw: { gemini: parts },
      usage: {
        input: (data.usageMetadata && data.usageMetadata.promptTokenCount) || 0,
        output: (data.usageMetadata && data.usageMetadata.candidatesTokenCount) || 0,
      },
    };
  }

  // ── Ollama ─────────────────────────────────────────────────────
  function toOllama(messages) {
    return messages.map((m) => {
      if (m.role === "assistant") {
        const out = { role: "assistant", content: m.content || "" };
        if (m.toolCalls && m.toolCalls.length) out.tool_calls = m.toolCalls.map((c) => ({ function: { name: c.name, arguments: c.args || {} } }));
        return out;
      }
      if (m.role === "tool") return { role: "tool", content: m.content, tool_name: m.name };
      return { role: m.role, content: m.content || "" };
    });
  }
  async function ollama(p, model, key, messages, tools, signal) {
    const host = ((HR.state && HR.state.ollamaHost) || "http://127.0.0.1:11434").replace(/\/+$/, "");
    const body = { model, messages: toOllama(messages), stream: false, options: { temperature: TEMPERATURE } };
    if (tools && tools.length) body.tools = tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } }));
    const data = await request({ ...p, base: host }, { path: "/api/chat", body, signal });
    const msg = data.message || {};
    return {
      text: msg.content || "",
      toolCalls: (msg.tool_calls || []).map((c) => ({
        id: newId(), name: c.function && c.function.name, args: parseArgs(c.function && c.function.arguments),
      })).filter((c) => c.name),
      usage: { input: data.prompt_eval_count || 0, output: data.eval_count || 0 },
    };
  }

  async function complete(p, model, key, messages, tools, signal) {
    if (p.kind === "openai") return openai(p, model, key, messages, tools, signal);
    if (p.kind === "anthropic") return anthropic(p, model, key, messages, tools, signal);
    if (p.kind === "gemini") return gemini(p, model, key, messages, tools, signal);
    if (p.kind === "ollama") return ollama(p, model, key, messages, tools, signal);
    throw new Error(`Unknown provider kind: ${p.kind}`);
  }

  // ── Model lists ────────────────────────────────────────────────
  async function listModels(p, key) {
    try {
      if (p.kind === "ollama") {
        const host = ((HR.state && HR.state.ollamaHost) || "http://127.0.0.1:11434").replace(/\/+$/, "");
        const d = await request({ ...p, base: host }, { path: "/api/tags", method: "GET" });
        return (d.models || []).map((m) => m.name).filter(Boolean);
      }
      if (p.bridge) {
        const d = await request(p, { route: "models", key });
        return (d.data || []).map((m) => m.id).filter(Boolean);
      }
      if (p.kind === "gemini") {
        const d = await request({ ...p, base: "" }, { path: p.modelsUrl, method: "GET", headers: { "x-goog-api-key": key } });
        return (d.models || [])
          .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes("generateContent"))
          .map((m) => String(m.name || "").replace(/^models\//, "")).filter(Boolean);
      }
      if (p.kind === "anthropic") {
        const d = await request({ ...p, base: "" }, {
          path: p.modelsUrl, method: "GET",
          headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        });
        return (d.data || []).map((m) => m.id).filter(Boolean);
      }
      const url = p.modelsUrl;
      const d = url
        ? await request({ ...p, base: "", bases: null }, { path: url, method: "GET", headers: { Authorization: `Bearer ${key}` } })
        : p.modelsPath
          ? await request(p, { path: p.modelsPath, method: "GET", headers: { Authorization: `Bearer ${key}` } })
          : null;
      if (!d) return [];
      return (Array.isArray(d) ? d : d.data || d.models || []).map((m) => m.id || m.name).filter(Boolean);
    } catch {
      return [];
    }
  }

  return { complete, listModels, providerError, toOpenAI, toAnthropic, toGemini, toOllama };
})();
