<div align="center">

<img src=".github/assets/banner.svg" alt="Barracudask — a living fishing atlas on a 3D globe" width="100%" />

<br/>

**A living fishing atlas on a 3D globe — with an AI fish specialist that flies the earth to show you what it's describing.**

[![License](https://img.shields.io/badge/license-Apache--2.0-34f5c5?style=flat-square)](LICENSE)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20|%20Windows%20|%20Linux%20|%20iOS-38bdf8?style=flat-square)](#run-it-on-every-platform)
[![Built with Tauri v2](https://img.shields.io/badge/built%20with-Tauri%20v2-0a1a2b?style=flat-square)](https://tauri.app)
[![Frontend](https://img.shields.io/badge/frontend-vanilla%20JS%20·%20no%20build%20step-8ba3c2?style=flat-square)](docs/ARCHITECTURE.md)
[![Data](https://img.shields.io/badge/data-local--first-34f5c5?style=flat-square)](#your-keys-your-machine)

</div>

---

Ask about any fish — what it is, where to catch it, how it migrates — and Barracudask's specialist answers **and** drives the globe: the earth spins over, glowing arcs trace the migration route, and pins mark the catch spots. So you don't just read the answer — you see it.

Built in the HashCortx / HashCerebrum family: **Tauri v2**, **vanilla JS (no build step)**, local-first, your keys stay on your machine.

<div align="center">

<img src=".github/assets/layout.svg" alt="The Barracudask interface: species list, 3D globe, and the fish specialist chat" width="92%" />

</div>

## Contents

- [What it does](#what-it-does)
- [How the magic works](#how-the-magic-works)
- [Run it on every platform](#run-it-on-every-platform)
- [Give the specialist a brain](#give-the-specialist-a-brain)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [An honest note on migration routes](#an-honest-note-on-migration-routes)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License & credits](#license--credits)

## What it does

- **3D earth** (globe.gl / Three.js) with day (Blue Marble) and night-lights imagery — all bundled, renders fully offline.
- **Fish specialist agent** — a grounded AI that returns a plain-English answer plus *globe actions* (fly here, draw this route, drop these pins). Powered by your choice of provider, or a local Ollama model.
- **Curated atlas** — **24** well-known sport and food fish with facts, catch hotspots, and real migration routes (bluefin tuna's Atlantic crossing, the European eel to the Sargasso, salmon runs, cod to Lofoten…), grouped by habitat.
- **Live lookups** — ask about *any* other species and Barracudask pulls real records from **GBIF** + **OBIS**, a photo and blurb from **Wikipedia**, drops pins where it's actually recorded, and draws an **estimated** seasonal route from those records.
- **Online *and* offline** — switch in Settings. Offline uses only bundled data + a local model (great out on the water); online adds live databases and cloud AI.
- **Responsive** — the three-column desktop workspace folds into a full-bleed globe with slide-in drawers on phones and tablets.

## How the magic works

The agent is told to end every reply with a small JSON block of globe actions. `app.js` parses it, strips it from the visible text, and runs it on the globe — so the words and the earth stay in sync.

<div align="center">

<img src=".github/assets/action-protocol.svg" alt="The action protocol: the specialist appends a JSON action block that app.js runs on the globe" width="92%" />

</div>

```json
{ "actions": [ { "type": "showFish", "id": "atlantic-bluefin-tuna" } ] }
```

| Action | What it does |
| --- | --- |
| `showFish` | Focus a curated species — fly over, draw its route (or catch spots if resident) |
| `lookup` | Any non-curated fish — fetch live GBIF/OBIS records + a photo, pin and estimate a route |
| `flyTo` | Move the camera to a place the specialist mentions |
| `clear` / `home` | Remove routes and pins / return to the spinning earth |

## Run it on every platform

Barracudask is a Tauri v2 desktop app that also targets iOS and Android. You need **Rust** (`cargo`) and **Node** installed.

```bash
npm install          # one-time: fetches the Tauri CLI
npm run tauri dev    # launch the desktop app (first run compiles Rust once, ~a minute)
npm run tauri build  # produce a native installer for your OS
```

<details>
<summary><b>Per-platform prerequisites &amp; output</b></summary>

<br/>

| Platform | Prerequisites | Build output |
| --- | --- | --- |
| **macOS** | Xcode Command Line Tools | `.dmg` / `.app` |
| **Windows** | Microsoft C++ Build Tools · WebView2 (preinstalled on Win 11) | `.msi` / `.exe` |
| **Linux** | `webkit2gtk-4.1`, `libappindicator`, `librsvg`, build essentials | `.deb` / `.rpm` / `.AppImage` |
| **iOS** | Xcode + an Apple developer account | `.ipa` (via `tauri ios`) |

**Linux (Debian/Ubuntu) dependencies:**

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

**iOS / Android (mobile-ready).** The bundle identifier and the full iOS/Android icon sets are already in the repo, and the Tauri config declares both mobile targets. Scaffold and run the native projects when you have a build environment:

```bash
npm run tauri ios init      # generates the Xcode project (needs Xcode)
npm run tauri ios dev       # run on a simulator or device

npm run tauri android init  # generates the Android Studio project
npm run tauri android dev
```

</details>

### Your keys, your machine

Barracudask is local-first. Provider API keys are stored in the app's local storage, never uploaded and never committed. Live species data comes straight from public databases (GBIF, OBIS, Wikipedia). With no provider set, the app still works in **local mode** from the bundled atlas.

## Give the specialist a brain

Open **Settings** and pick one:

- **A provider key** — Groq, Google Gemini, OpenRouter, Cerebras, SambaNova, Together, Mistral, DeepSeek, OpenAI, Anthropic, Moonshot / Kimi, or NVIDIA NIM. **13 providers**, keys stored locally.
- **Ollama (offline)** — set the host (default `http://127.0.0.1:11434`) and a model you've pulled. No key, fully private.

Adding another provider is a one-entry edit in [`src/js/data/providers.js`](src/js/data/providers.js) plus its host in the CSP — see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Architecture

Vanilla JS, one global `HR.*` namespace, **no bundler** — the frontend is served straight from `src/`. Code is split into small, single-purpose modules so the atlas and provider roster scale without any file becoming a monolith.

<div align="center">

<img src=".github/assets/architecture.svg" alt="Barracudask architecture: presentation, core, data, platform bridge and Rust backend" width="96%" />

</div>

Full module map and the "how to add a fish / provider / globe action" guides live in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Project structure

```
src/                      frontend (served directly, no bundler)
  index.html              three-column shell: catalog · globe · chat
  main.js                 intro splash + Tauri window-state restore
  assets/brand/           the barracuda logo (app + icon source)
  css/styles.css          deep-sea theme + responsive drawers
  platform/               HR.* runtime (Tauri vs browser), keychain
  js/
    data/
      fish/               curated atlas, split by habitat (+ registry)
      providers.js        the 13-provider AI registry
      sources.js          GBIF / OBIS / Wikipedia live layer
    globe.js              globe.gl wrapper — fly-to, arcs, pins
    agent/
      prompt.js           system prompt + globe-action protocol
      index.js            multi-provider LLM transport + orchestration
    ui/                   catalog · chat · settings · icons
    app.js                orchestrator (state, action executor, layout)
  vendor/                 globe.gl + bundled 8K earth textures (offline)
src-tauri/                Rust backend (window, HashMeter usage log)
```

## An honest note on migration routes

Fish facts and "where to catch them" are well covered by data. Clean, *tracked* migration routes only exist for a handful of famous species — those are drawn as **documented** routes. For everything else, Barracudask draws an **estimated** route from where the fish actually shows up through the seasons, and labels it clearly as an estimate. It never pretends an estimate is a tracked path.

## Roadmap

- [ ] Ship verified iOS and Android builds
- [ ] Species comparison view (two fish, side by side on the globe)
- [ ] Saved trips — pin your own catch spots and seasons
- [ ] Expand the curated atlas past 24 species, community-contributed
- [ ] Tide, moon-phase and sea-temperature overlays

## Contributing

Contributions are welcome. Please read **[CONTRIBUTING.md](CONTRIBUTING.md)** for the workflow and coding conventions, and note the **[Code of Conduct](CODE_OF_CONDUCT.md)**. Found a security issue? See **[SECURITY.md](SECURITY.md)**.

## License &amp; credits

Released under the **[Apache License 2.0](LICENSE)**.

- Globe rendering: [globe.gl](https://github.com/vasturiano/globe.gl) + [Three.js](https://threejs.org) (MIT).
- Earth textures: NASA Blue Marble / night lights.
- Data: [GBIF](https://www.gbif.org), [OBIS](https://obis.org), and [Wikipedia](https://www.wikipedia.org). Please respect each source's terms.

<div align="center">
<br/>
<img src=".github/assets/logo.svg" alt="Barracudask" width="76" />
<br/>
<sub>Barracudask — see the fish, not just read about them.</sub>
</div>
