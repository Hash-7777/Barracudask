# Barracudask 

**A living fishing atlas on a 3D globe — with an AI fish specialist that flies the earth to show you what it's describing.**

Ask about any fish — what it is, where to catch it, how it migrates — and HashReef's specialist answers *and* drives the globe: the earth spins over, glowing arcs trace the migration route, and pins mark the catch spots. So you don't just read the answer — you see it.

Built in the HashCortx / HashCerebrum family: Tauri v2, vanilla JS (no build step), local-first, your keys stay on your machine.

---

## What it does

- **3D earth** (globe.gl / Three.js) with day (Blue Marble) and night-lights imagery — all bundled, renders fully offline.
- **Fish specialist agent** — a grounded AI that returns a plain-English answer plus *globe actions* (fly here, draw this route, drop these pins). Powered by your choice of provider, or a local Ollama model.
- **Curated atlas** — 16 well-known sport/food fish with facts, catch hotspots, and real migration routes (bluefin tuna's Atlantic crossing, the European eel to the Sargasso, salmon runs, cod to Lofoten…).
- **Live lookups** — ask about *any* other species and HashReef pulls real records from **GBIF** + **OBIS**, a photo and blurb from **Wikipedia**, drops pins where it's actually recorded, and draws an **estimated** seasonal route from those records.
- **Online *and* offline** — switch in Settings. Offline uses only bundled data + a local model (great out on the water); online adds live databases and cloud AI.

### An honest note on migration routes
Fish facts and "where to catch them" are well covered by data. Clean, *tracked* migration routes only exist for a handful of famous species — those are drawn as **documented** routes. For everything else, HashReef draws an **estimated** route from where the fish actually shows up through the seasons, and labels it clearly as an estimate. It never pretends an estimate is a tracked path.

---

## Run it

```bash
npm install          # one-time: fetches the Tauri CLI
npm run tauri dev     # launch the desktop app
npm run tauri build   # produce a .dmg / .app (or .exe / .AppImage)
```

Requires Rust (`cargo`) and Node. First `dev` build compiles the Rust side once (~a minute).

### Give the specialist a brain
Open **⚙ Settings** and pick one:
- **A provider key** — Groq, Google Gemini, OpenRouter, Cerebras, SambaNova, Together, Mistral, DeepSeek, OpenAI, or Anthropic. Keys are stored locally (localStorage), never uploaded.
- **Ollama (offline)** — set the host (default `http://127.0.0.1:11434`) and a model you've pulled. No key, fully private.

With no provider set, HashReef still works in **local mode**: type a fish name and the globe responds from the curated set.

---

## How the magic works

The agent is told to end every reply with a small JSON block of globe actions:

```json
{ "actions": [ { "type": "showFish", "id": "atlantic-bluefin-tuna" } ] }
```

`app.js` parses that, strips it from the visible text, and runs it on the globe — `showFish` (curated route + pins + fly-to), `lookup` (live GBIF/OBIS species), `flyTo`, `clear`, `home`. That structured hand-off is what keeps the words and the earth in sync.

---

## Project structure

```
src/                     frontend (served directly, no bundler)
  index.html             three-column shell: catalog · globe · chat
  main.js                intro splash + Tauri window-state restore
  css/styles.css         ocean theme
  platform/              HR.* namespace (Tauri vs browser), key storage
  js/
    data/fish.js         curated species + routes (the offline core)
    data/sources.js      GBIF / OBIS / Wikipedia live layer
    globe.js             globe.gl wrapper — fly-to, arcs, pins
    agent.js             multi-provider LLM + action protocol
    ui/                  catalog · chat · settings
    app.js               orchestrator (state, action executor, info cards)
  vendor/                globe.gl + bundled earth textures (offline)
src-tauri/               Rust backend (window, HashMeter usage log)
```

---

## Credits & licenses

- Globe rendering: [globe.gl](https://github.com/vasturiano/globe.gl) + [Three.js](https://threejs.org) (MIT).
- Earth textures: NASA Blue Marble / night lights (via the three-globe examples).
- Data: [GBIF](https://www.gbif.org), [OBIS](https://obis.org), and [Wikipedia](https://www.wikipedia.org). Please respect each source's terms.

> **Working name.** If you rename the app, change the bundle identifier `com.hashreef.app` in `src-tauri/tauri.conf.json` **once**, before shipping — it keys where your settings and keys are stored.
