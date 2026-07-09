# Architecture

Barracudask is a **Tauri v2** desktop app with a **vanilla-JavaScript** frontend and
a thin **Rust** backend. There is **no bundler and no build step** for the frontend —
the files in `src/` are served exactly as written. This is a deliberate choice shared
with the HashCortx / HashCerebrum apps: it keeps the code inspectable, dependency-free,
and instant to iterate on.

<div align="center">
<img src="../.github/assets/architecture.svg" alt="Barracudask architecture" width="96%" />
</div>

## The `HR.*` namespace

Every module attaches to one global object, `window.HR`. There are no ES-module
imports; instead, `index.html` loads plain `<script>` tags in a deliberate order and
each file does:

```js
window.HR = window.HR || {};
HR.something = ...;
```

Feature code never touches Tauri APIs directly — it goes through `HR.*` (for example
`HR.invoke`, `HR.openExternal`, `HR.usageLog`), so the same frontend also runs in a
plain browser for preview.

## Layers

| Layer | Files | Responsibility |
| --- | --- | --- |
| **Presentation** | `index.html`, `js/ui/*` | The three-panel shell, the SVG icon sprite, and the catalog / chat / settings views. |
| **Core** | `js/app.js`, `js/globe.js`, `js/agent/*` | State, the globe wrapper, and the AI specialist. `app.js` is the orchestrator and the sole executor of globe actions. |
| **Data** | `js/data/fish/*`, `js/data/providers.js`, `js/data/sources.js` | The curated atlas, the AI provider registry, and the live GBIF/OBIS/Wikipedia layer. |
| **Platform bridge** | `platform/*` | Runtime detection (Tauri vs web) and the key store. |
| **Backend** | `src-tauri/` | The native window and the measured token-usage log. |

## Load order (`index.html`)

Order matters because there are no imports. The current order is:

```
vendor/globe.gl.min.js
platform/index.js          → HR.isTauri, HR.invoke, HR.openExternal, HR.usageLog
platform/tauri/keychain.js → HR.keychain
js/ui/icons.js             → HR.icon, the SVG sprite
js/data/fish/pelagic.js        ┐
js/data/fish/reef-demersal.js  │ each appends species to HR.FISH
js/data/fish/diadromous.js     │
js/data/fish/freshwater.js     ┘
js/data/fish/registry.js   → HR.fishById, HR.findFish, HR.fishDirectory
js/data/sources.js         → HR.sources
js/data/providers.js       → HR.PROVIDERS, HR.PROVIDER_ORDER
js/globe.js                → HR.globe
js/agent/prompt.js         → HR.agentProtocol (systemPrompt, extractActions)
js/agent/index.js          → HR.agent (reads HR.PROVIDERS + HR.agentProtocol)
js/ui/catalog.js, chat.js, settings.js
js/app.js                  → HR.app (boots everything)
main.js                    → intro splash + window restore
```

Two rules follow from this:

- **Providers and the prompt module load before `agent/index.js`**, because the agent
  reads `HR.PROVIDERS` and `HR.agentProtocol` when its IIFE runs.
- **The fish habitat files load before `registry.js`** is not required (the lookups run
  lazily), but is kept for readability.

## The globe-action protocol

The specialist and the globe stay in sync through a tiny contract, defined in
`js/agent/prompt.js` and executed in `js/app.js`:

1. The system prompt grounds the model on `HR.fishDirectory()` and instructs it to end
   every reply with a fenced ```` ```json { "actions": [...] } ```` block.
2. `HR.agentProtocol.extractActions()` pulls that block out and returns the visible text
   plus the parsed actions.
3. `HR.app.runActions()` executes them: `showFish`, `lookup`, `flyTo`, `clear`, `home`.

See [the action-protocol diagram](../.github/assets/action-protocol.svg) for the flow.

## How to add things

### Add a fish

Drop one object into the matching habitat file under `src/js/data/fish/` — `pelagic.js`,
`reef-demersal.js`, `diadromous.js`, or `freshwater.js` (the file is chosen by the fish's
`category`). The full field shape is documented at the top of
`src/js/data/fish/registry.js`. Nothing else needs to change — the catalog, the agent's
grounding directory, and lookups all read `HR.FISH`.

### Add an AI provider

Add one entry to `HR.PROVIDERS` in `src/js/data/providers.js` (label, `kind`, `keyName`,
`base`, optional `modelsUrl`, `defaultModel`), add its id to `HR.PROVIDER_ORDER`, and add
its host to `connect-src` in the CSP in `src-tauri/tauri.conf.json`. It then appears in
Settings automatically. If it speaks a new dialect, add a `call…` transport in
`src/js/agent/index.js` and a branch in `ask()`.

### Add a globe action

Add a `case` in `HR.app.runActions()` (`src/js/app.js`) and document the new action in the
system prompt in `src/js/agent/prompt.js` so the model knows it exists.

## Backend

The Rust side is intentionally tiny (`src-tauri/src/`): it opens the window and exposes a
single custom command, `usage_log_append`, which writes **token counts only** (never any
message content) to `~/.barracudask/usage.jsonl`. That on-disk contract matches HashCortx
and HashCerebrum so **HashMeterAi** can report Barracudask usage as *measured* rather than
estimated. Do not rename its fields without updating the consumers.

## No-build, offline-first

The 8K earth textures and `globe.gl` are vendored under `src/vendor/`, so the globe
renders with no network. Live species data and cloud AI are additive — the app is fully
usable offline with the bundled atlas and a local Ollama model.
