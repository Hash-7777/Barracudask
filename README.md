<div align="center">

<img src=".github/assets/banner.svg" alt="Barracudask — a living fishing atlas on a 3D globe" width="100%" />

<br/>

**A living fishing atlas on a 3D globe — with an AI fish specialist that swims the earth to show you what it's describing.**

[![License](https://img.shields.io/badge/license-Apache--2.0-34f5c5?style=flat-square)](LICENSE)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20|%20Windows%20|%20Linux%20|%20iOS-38bdf8?style=flat-square)](#run-it-on-every-platform)
[![Built with Tauri v2](https://img.shields.io/badge/built%20with-Tauri%20v2-0a1a2b?style=flat-square)](https://tauri.app)
[![Frontend](https://img.shields.io/badge/frontend-vanilla%20JS%20·%20no%20build%20step-8ba3c2?style=flat-square)](docs/ARCHITECTURE.md)
[![Data](https://img.shields.io/badge/data-local--first-34f5c5?style=flat-square)](#your-keys-your-machine)

</div>

---

Cast a question about any fish — what it is, where to catch it, how far it roams — and Barracudask's specialist answers **and** takes the wheel of the globe: the earth spins over, glowing arcs trace the migration route, and pins drop on the catch spots. You don't just read the answer off a page — you watch it swim.

Built in the HashCortx / HashCerebrum family: **Tauri v2**, **vanilla JS (no build step)**, local-first, your keys never leave your boat.

## Contents

- [What's in the net](#whats-in-the-net)
- [How the magic works](#how-the-magic-works)
- [Run it on every platform](#run-it-on-every-platform)
- [Give the specialist a brain](#give-the-specialist-a-brain)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [An honest note on migration routes](#an-honest-note-on-migration-routes)
- [Contributing](#contributing)
- [License & credits](#license--credits)

## What's in the net

- **3D earth** (globe.gl / Three.js) with day (Blue Marble) and night-lights imagery — all bundled, renders fully offline, no signal required.
- **Fish specialist agent** — a grounded AI that hands back a plain-English answer plus *globe actions* (swim here, draw this route, drop these pins). Powered by your choice of provider, or a local Ollama model.
- **Curated atlas** — **24** well-known sport and food fish with facts, catch hotspots, and real migration routes (bluefin tuna's Atlantic crossing, the European eel's run to the Sargasso, salmon homing up their birth rivers, cod to Lofoten…), sorted by the water they swim in.
- **Live lookups** — ask about *any* other species and Barracudask reels in real records from **GBIF** + **OBIS**, a photo and a blurb from **Wikipedia**, drops pins where it's actually been caught on camera, and sketches an **estimated** seasonal route from those records.
- **Online *and* offline** — flip the switch in Settings. Offline runs on bundled data + a local model (perfect when you're miles past the last cell tower); online opens up live databases and cloud AI.
- **Responsive** — the three-column desktop deck folds down to a full-screen globe with slide-in drawers on phones and tablets, so it rides in your pocket too.

## How the magic works

The agent is told to end every reply with a small JSON block of globe actions. `app.js` parses it, strips it from the visible text, and runs it on the globe — so the words and the earth stay hooked together on the same line.

<div align="center">

<img src=".github/assets/action-protocol.svg" alt="The action protocol: the specialist appends a JSON action block that app.js runs on the globe" width="96%" />

</div>

```json
{ "actions": [ { "type": "showFish", "id": "atlantic-bluefin-tuna" } ] }
```

| Action | What it does |
| --- | --- |
| `showFish` | Focus a curated species — swim over, draw its route (or catch spots if it stays home) |
| `lookup` | Any fish not in the atlas — reel in live GBIF/OBIS records + a photo, pin them and estimate a route |
| `flyTo` | Steer the camera to a place the specialist mentions |
| `clear` / `home` | Haul in the routes and pins / return to the spinning earth |

## Run it on every platform

Barracudask is a Tauri v2 desktop app that also targets iOS and Android. You need **Rust** (`cargo`) and **Node** rigged up first.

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

**iOS / Android (mobile-ready).** The bundle identifier and the full iOS/Android icon sets are already aboard, and the Tauri config declares both mobile targets. Scaffold and run the native projects when you have a build environment:

```bash
npm run tauri ios init      # generates the Xcode project (needs Xcode)
npm run tauri ios dev       # run on a simulator or device

npm run tauri android init  # generates the Android Studio project
npm run tauri android dev
```

</details>

### Your keys, your machine

Barracudask is local-first. Provider API keys are stowed in the app's local storage on your machine — never uploaded, never committed. Live species data comes straight from the public databases (GBIF, OBIS, Wikipedia). With no provider set, the app still works in **local mode** from the bundled atlas, no strings attached.

## Give the specialist a brain

Open **Settings** and pick your bait:

- **A provider key** — Groq, Google Gemini, OpenRouter, Cerebras, SambaNova, Together, Mistral, DeepSeek, OpenAI, Anthropic, Moonshot / Kimi, or NVIDIA NIM. **13 providers**, keys kept local.
- **Ollama (offline)** — set the host (default `http://127.0.0.1:11434`) and a model you've pulled. No key, fully private, works dead offline.

Adding another provider is a one-entry cast in [`src/js/data/providers.js`](src/js/data/providers.js) plus its host in the CSP — see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Architecture

Vanilla JS, one global `HR.*` namespace, **no bundler** — the frontend is served straight from `src/`. The code is split into small, single-purpose modules so the atlas and the provider roster can grow without any one file swelling into a whale.

<div align="center">

<img src=".github/assets/architecture.svg" alt="Barracudask architecture: presentation, core, data, platform bridge and Rust backend" width="98%" />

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

Fish facts and "where to catch them" are well charted by data. Clean, *tracked* migration routes only exist for a handful of famous swimmers — those are drawn as **documented** routes. For everyone else, Barracudask sketches an **estimated** route from where the fish actually turns up through the seasons, and labels it plainly as an estimate. It never dresses up a guess as a tracked path — no red herrings.

## Contributing

New hands on deck are welcome. Please read **[CONTRIBUTING.md](CONTRIBUTING.md)** for the workflow and coding conventions, and mind the **[Code of Conduct](CODE_OF_CONDUCT.md)**. Snagged a security issue? See **[SECURITY.md](SECURITY.md)**.

## License &amp; credits

Released under the **[Apache License 2.0](LICENSE)**.

- **Logo:** the Barracudask barracuda is original artwork, **hand-drawn by the project's author**.
- Globe rendering: [globe.gl](https://github.com/vasturiano/globe.gl) + [Three.js](https://threejs.org) (MIT).
- Earth textures: NASA Blue Marble / night lights.
- Data: [GBIF](https://www.gbif.org), [OBIS](https://obis.org), and [Wikipedia](https://www.wikipedia.org). Please respect each source's terms.

<div align="center">
<br/>
<img src=".github/assets/logo.svg" alt="Barracudask" width="76" />
<br/>
<sub>Barracudask — see the fish, not just read about them.</sub>
</div>
