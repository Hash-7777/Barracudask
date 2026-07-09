// ==============================================================
// data/providers.js — AI provider registry
//
// The single source of truth for every AI backend the fish specialist
// can use, mirroring HashCortx. Keys live in localStorage (never here);
// each provider is fetched directly and must be CSP-allowlisted in
// src-tauri/tauri.conf.json.
//
// To ADD a provider: add one entry here (and its host to the CSP), then
// it appears in Settings automatically — no agent code changes needed.
//
// Provider kinds (how agent/index.js talks to it):
//   openai    — OpenAI-compatible POST /chat/completions
//   anthropic — POST /messages (browser-direct header)
//   gemini    — generativeLanguage :generateContent
//   ollama    — local POST /api/chat (offline, no key)
//
// Fields: label, kind, keyName (localStorage key, null for Ollama),
//   base (API root), modelsUrl? (optional live model list), defaultModel.
// ==============================================================

window.HR = window.HR || {};

HR.PROVIDERS = {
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

// Display order in Settings (Ollama first — the offline default).
HR.PROVIDER_ORDER = [
  "ollama", "groq", "gemini", "openrouter", "cerebras",
  "sambanova", "together", "mistral", "deepseek", "openai",
  "anthropic", "moonshot", "nvidia",
];
