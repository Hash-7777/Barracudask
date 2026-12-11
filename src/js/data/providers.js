// ==============================================================
// data/providers.js — AI provider registry
//
// Every AI backend the fish specialist can use. Keys live in localStorage
// (never here). A provider reached from the page must be listed in the CSP
// in src-tauri/tauri.conf.json; one whose servers refuse a request made
// from a web page (`bridge`) is sent by the app itself, to an address fixed
// in src-tauri/src/commands/provider.rs.
//
// To ADD a provider: add one entry here (and its host to the CSP), then it
// appears in Settings automatically.
//
// Kinds (how agent/transport.js talks to it):
//   openai    — OpenAI-compatible POST /chat/completions, function tools
//   anthropic — POST /v1/messages (browser-direct header), tool_use blocks
//   gemini    — :generateContent, functionDeclarations, key in a header
//   ollama    — local POST /api/chat (offline, no key), function tools
//
// Fields: label, kind, keyName (localStorage key; null for Ollama), base
// (API root), bases (several roots tried in turn), bridge, modelsUrl,
// defaultModel (used until a current model is picked from the live list,
// see agent/models.js), keyUrl (where a person gets a key).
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
    keyUrl: "https://console.groq.com/keys",
  },
  gemini: {
    label: "Google Gemini",
    kind: "gemini",
    keyName: "geminiKey",
    base: "https://generativelanguage.googleapis.com/v1beta",
    modelsUrl: "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200",
    defaultModel: "gemini-2.5-flash",
    keyUrl: "https://aistudio.google.com/apikey",
  },
  openrouter: {
    label: "OpenRouter",
    kind: "openai",
    keyName: "openRouterKey",
    base: "https://openrouter.ai/api/v1",
    // OpenRouter attributes requests to an app; these are not credentials.
    headers: { "HTTP-Referer": "https://github.com/Hash-7777/Barracudask", "X-Title": "Barracudask" },
    defaultModel: "openrouter/auto",
    keyUrl: "https://openrouter.ai/keys",
  },
  cerebras: {
    label: "Cerebras",
    kind: "openai",
    keyName: "cerebrasKey",
    base: "https://api.cerebras.ai/v1",
    modelsUrl: "https://api.cerebras.ai/v1/models",
    defaultModel: "llama-3.3-70b",
    keyUrl: "https://cloud.cerebras.ai",
  },
  sambanova: {
    label: "SambaNova",
    kind: "openai",
    keyName: "sambaKey",
    bridge: "samba",
    defaultModel: "Meta-Llama-3.3-70B-Instruct",
    keyUrl: "https://cloud.sambanova.ai/apis",
  },
  together: {
    label: "Together AI",
    kind: "openai",
    keyName: "togetherKey",
    base: "https://api.together.xyz/v1",
    modelsUrl: "https://api.together.xyz/v1/models",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    keyUrl: "https://api.together.ai/settings/api-keys",
  },
  mistral: {
    label: "Mistral",
    kind: "openai",
    keyName: "mistralKey",
    base: "https://api.mistral.ai/v1",
    defaultModel: "mistral-small-latest", // a living alias, kept current by Mistral
    keyUrl: "https://console.mistral.ai/api-keys",
  },
  deepseek: {
    label: "DeepSeek",
    kind: "openai",
    keyName: "deepseekKey",
    base: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat", // a living alias, kept current by DeepSeek
    keyUrl: "https://platform.deepseek.com/api_keys",
  },
  openai: {
    label: "OpenAI",
    kind: "openai",
    keyName: "openaiKey",
    base: "https://api.openai.com/v1",
    modelsUrl: "https://api.openai.com/v1/models",
    defaultModel: "gpt-4.1-mini",
    keyUrl: "https://platform.openai.com/api-keys",
  },
  anthropic: {
    label: "Anthropic",
    kind: "anthropic",
    keyName: "anthropicKey",
    base: "https://api.anthropic.com/v1",
    modelsUrl: "https://api.anthropic.com/v1/models?limit=100",
    defaultModel: "claude-haiku-4-5",
    keyUrl: "https://console.anthropic.com/settings/keys",
  },
  moonshot: {
    label: "Moonshot (Kimi)",
    kind: "openai",
    keyName: "moonshotKey",
    // Two separate account systems: a key from one is refused by the other,
    // so a refusal from the first is retried on the second.
    bases: ["https://api.moonshot.ai/v1", "https://api.moonshot.cn/v1"],
    modelsPath: "/models",
    defaultModel: "moonshot-v1-32k",
    keyUrl: "https://platform.moonshot.ai/console/api-keys",
  },
  nvidia: {
    label: "NVIDIA",
    kind: "openai",
    keyName: "nvidiaKey",
    bridge: "nvidia",
    defaultModel: "meta/llama-3.3-70b-instruct",
    keyUrl: "https://build.nvidia.com",
  },
};

// Display order in Settings, and the order failover tries other providers.
HR.PROVIDER_ORDER = [
  "ollama", "groq", "gemini", "openrouter", "cerebras",
  "sambanova", "together", "mistral", "deepseek", "openai",
  "anthropic", "moonshot", "nvidia",
];
