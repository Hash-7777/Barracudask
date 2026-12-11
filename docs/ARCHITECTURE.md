# Architecture

Barracudask is a **Tauri v2** desktop app with a **vanilla JavaScript** frontend and a
small **Rust** backend. The frontend has no bundler and no build step: the files in
`src/` are served exactly as written.

<div align="center">
<img src="../.github/assets/architecture.svg" alt="Barracudask architecture" width="96%" />
</div>

## One namespace, a fixed load order

Every module attaches to one global, `window.HR`. There are no imports: `index.html`
loads plain `<script>` tags in order, and each file does `window.HR = window.HR || {}`.
Feature code never calls Tauri directly; it goes through `HR.invoke`, `HR.openExternal`
and `HR.usageLog`, so the same frontend also runs in a plain browser for preview.

```
vendor/globe.gl.min.js        the 3D globe (globe.gl, Three.js bundled)
platform/index.js             HR.esc, HR.isTauri, HR.invoke, HR.openExternal, HR.usageLog
platform/tauri/keychain.js    HR.keychain (keys in localStorage)
js/ui/icons.js                HR.icon, the SVG sprite
js/data/fish/*.js             the curated atlas, one file per habitat
js/data/fish/registry.js      HR.fishById, HR.findFish
js/data/sources.js            HR.sources: GBIF, OBIS, Wikipedia, Open-Meteo
js/data/providers.js          HR.PROVIDERS, HR.PROVIDER_ORDER
js/geo.js                     HR.geo: land map, centre on the sphere, distance
js/globe.js                   HR.globe: routes, hotspots, records, places, areas
js/agent/prompt.js            HR.agentProtocol: system prompts, text protocol
js/agent/transport.js         HR.transport: one request per provider shape
js/agent/models.js            HR.models: choosing a current model
js/agent/tools.js             HR.agentTools: tool definitions and runners
js/agent/index.js             HR.agent: the run, failover, local mode
js/ui/catalog.js, chat.js, settings.js
js/app.js                     HR.app: state, details panel, the only code that draws
main.js                       window size and position, intro splash
```

## The fish specialist

<div align="center">
<img src="../.github/assets/agent.svg" alt="The specialist's run: a question goes to the model with ten tools; tool calls run in the app and draw on the globe; results go back to the model until it answers" width="96%" />
</div>

A question becomes a run of up to seven model turns (`js/agent/index.js`):

1. The model gets the system prompt (`prompt.js`), the last twelve turns, the question,
   and the ten tool definitions (`tools.js`).
2. When it calls tools, each runs in the app, draws on the globe through `HR.app`, and
   returns compact JSON. The chat shows each step as it runs.
3. The results go back and the model continues, until it answers in text.

`transport.js` translates the neutral conversation into each provider's shape:
OpenAI-compatible function tools, Anthropic `tool_use` and `tool_result` blocks, Gemini
`functionDeclarations` (replaying the model's own signed parts), and Ollama tools. Its
errors say whether to try another provider, retry without tools, or pick another model.

- **Failover:** a provider that fails with a network error, 408, 409, 429, 5xx, 401 or 403
  hands the question to the next provider with a key, up to three.
- **Models:** unless one is set in Settings, `models.js` reads the provider's live model
  list, prefers current tool-capable models, and keeps the choice for a week. A "model not
  found" answer drops the choice and picks again once.
- **No tool calling:** the model is retried at once with the text protocol (a trailing
  fenced json block of globe actions), and remembered.
- **Stop:** every request takes the run's AbortSignal.
- **Local mode:** with no provider, an atlas fish is shown from the atlas and any other
  short fish name is looked up live.

`scripts/checks/agent.mjs` runs the real agent files against a scripted model in each
provider shape and holds all of the above.

## Data

- **Atlas** (`js/data/fish/`): 25 species. Facts follow FishBase and the IUCN Red List.
  Routes are `known` (documented), `estimated` (approximate, labelled so) or `resident`.
  `scripts/checks/atlas.mjs` checks the shape and ranges, and checks every point of a
  sea or sea-run fish against the land map; river points carry `river: true`.
- **Live records** (`js/data/sources.js`): a name is resolved through GBIF (common names
  ranked by exactness, then by record count; fish only). Records come from one summary
  request (exact counts per month and country) plus four pages spread through all
  records, drawn exactly where they were recorded. OBIS is the fallback for marine
  species. Requests go out at most two at a time per host, retry after a 429, and are
  cached for 15 minutes.
- **Places and water:** Open-Meteo geocoding, marine and weather APIs; moon phase is
  computed locally. "Fish near" is an OBIS checklist over a square around the point.
- **Land map** (`src/vendor/assets/land-mask.png`, 3600 x 1800): read in a canvas by
  `geo.js` and by `scripts/checks/lib/land-mask.mjs` in Node.

## Backend (`src-tauri/`)

Two commands:

- `usage_log_append` appends one line of metadata (time, model, token counts) to
  `~/.barracudask/usage.jsonl`.
- `provider_bridge` sends requests for SambaNova and NVIDIA, whose servers refuse a
  request from a web page. The page names a provider and a route; the address is fixed
  in Rust, redirects are not followed, the key and body are checked, the reply is capped.

Every other request is made from the page, and every host is listed in `connect-src` in
`src-tauri/tauri.conf.json`. `scripts/checks/csp.mjs` fails if a fetched host is missing.

## How to add things

- **A fish:** one object in the matching habitat file. Run `npm run check`.
- **A provider:** one entry in `js/data/providers.js` and its host in the CSP.
- **A tool:** a definition and a runner in `js/agent/tools.js`, a line in `describe()`,
  and a rule in the tools prompt if the model needs one.
