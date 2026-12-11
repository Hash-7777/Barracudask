// ==============================================================
// agent/models.js — Picking a current model for each provider
//
// Model names go stale: providers retire them every few months, and a
// hard-coded default that worked at release answers "model not found" a
// season later. So unless a model is set in Settings, the provider's own
// live list is read once, a current model is chosen from it by preference,
// and the choice is kept for a week. When a request still says the model is
// gone, the choice is dropped and made again (agent/index.js).
//
// Preferences favour models that call tools well and answer fast. Among
// several matches of one preference, the highest version wins.
// ==============================================================

window.HR = window.HR || {};

HR.models = (function () {
  "use strict";

  const CACHE_KEY = "hr_models_v1";
  const WEEK = 7 * 24 * 3600 * 1000;

  const NOT_CHAT = /embed|whisper|tts|audio|image|vision-only|guard|moderation|rerank|transcribe|realtime|search|dall-e|davinci|babbage|instruct-?v0|codex|computer-use|robotics|live|native-audio|veo|imagen|lyria|learnlm|aqa|gemma-3n|deep-research|nano-banana/i;

  const PREFER = {
    groq: [/^openai\/gpt-oss-120b$/, /^llama-3\.3-70b-versatile$/, /^moonshotai\/kimi-k2/, /^meta-llama\/llama-4-maverick/, /^qwen\/qwen3-32b$/],
    cerebras: [/^gpt-oss-120b$/, /^qwen-3-235b.*instruct/, /^llama-3\.3-70b$/, /^llama/],
    openai: [/^gpt-4\.1-mini$/, /^gpt-5(\.\d+)?-mini$/, /^gpt-4o-mini$/],
    anthropic: [/^claude-haiku-\d/, /^claude-sonnet-\d/, /^claude-3-5-haiku/],
    gemini: [/^gemini-\d+(\.\d+)?-flash$/, /^gemini-\d+(\.\d+)?-flash(?!.*(lite|image|tts|thinking))/, /^gemini-\d+(\.\d+)?-pro$/],
    moonshot: [/^kimi-k2(\.\d+)?$/, /^kimi-k2-turbo/, /^kimi-k2/, /^moonshot-v1-32k$/],
    together: [/Llama-3\.3-70B-Instruct-Turbo$/, /Qwen3.*Instruct/, /Llama-4-Maverick/],
    sambanova: [/^Meta-Llama-3\.3-70B-Instruct$/, /^DeepSeek-V3/, /^Llama-4-Maverick/],
    nvidia: [/^meta\/llama-3\.3-70b-instruct$/, /^meta\/llama-4-maverick/, /^qwen\//],
  };

  // Natural version order: gemini-2.5-flash after gemini-2.0-flash,
  // claude-haiku-4-5 after claude-haiku-4.
  function versionKey(id) {
    return (String(id).match(/\d+/g) || []).map(Number);
  }
  function newer(a, b) {
    const x = versionKey(a), y = versionKey(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (x[i] || 0) - (y[i] || 0);
      if (d) return d > 0;
    }
    return String(a).length < String(b).length; // the undated alias wins a tie
  }

  // Pure: the best model in `ids` for a provider, or null.
  function choose(providerId, ids) {
    const list = (ids || []).filter((id) => id && !NOT_CHAT.test(id));
    for (const re of PREFER[providerId] || []) {
      const hits = list.filter((id) => re.test(id));
      if (!hits.length) continue;
      // Dated snapshots and previews lose to the plain alias of the same line.
      const stable = hits.filter((id) => !/preview|exp|-\d{4}-\d{2}-\d{2}$|\d{8}$/.test(id));
      const pool = stable.length ? stable : hits;
      return pool.reduce((best, id) => (newer(id, best) ? id : best));
    }
    return null;
  }

  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch { return {}; }
  }
  function writeCache(c) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch {}
  }

  // The model to use: Settings first, then this week's pick, then a fresh
  // pick from the live list, then the registry's default.
  async function pick(providerId, p, key, { fresh = false } = {}) {
    const st = HR.state || {};
    if (st.provider === providerId && st.model && st.model.trim()) return { model: st.model.trim(), pinned: true };
    const cache = readCache();
    const hit = cache[providerId];
    if (!fresh && hit && hit.model && Date.now() - hit.at < WEEK) return { model: hit.model, pinned: false };
    if (!PREFER[providerId] || p.kind === "ollama") {
      if (p.kind === "ollama") {
        const local = await HR.transport.listModels(p, key);
        if (local.length) {
          const tooly = local.find((m) => /qwen3|qwen2\.5|llama3\.[123]|mistral-nemo|gpt-oss|granite|command-r/i.test(m));
          return { model: tooly || local[0], pinned: false };
        }
      }
      return { model: p.defaultModel, pinned: false };
    }
    const ids = await HR.transport.listModels(p, key);
    const model = choose(providerId, ids) || p.defaultModel;
    if (ids.length) { cache[providerId] = { model, at: Date.now() }; writeCache(cache); }
    return { model, pinned: false };
  }

  function forget(providerId) {
    const c = readCache();
    delete c[providerId];
    writeCache(c);
  }

  return { pick, choose, forget };
})();
