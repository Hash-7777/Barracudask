<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="104" alt="Barracudask">

# Barracudask

### Ask any fish. Watch the ocean answer.

A 3D fishing atlas with an AI fish specialist that flies the globe as it talks:<br>
migration routes, catch spots, real sighting records and today's water, on your keys or fully offline.

**Version 0.1.0 is an early preview: still under development, not a stable release.**

<a href="https://github.com/Hash-7777/Barracudask/releases"><img alt="Download" src="https://img.shields.io/badge/Download%20preview-238636?style=flat-square&logo=apple&logoColor=ffffff"></a>
<a href="https://github.com/Hash-7777/Barracudask/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Hash-7777/Barracudask/actions/workflows/ci.yml/badge.svg"></a>
<img alt="Apache-2.0" src="https://img.shields.io/badge/Apache--2.0-2d333b?style=flat-square">
<img alt="macOS Apple Silicon" src="https://img.shields.io/badge/macOS%20Apple%20Silicon-2d333b?style=flat-square&logo=apple&logoColor=c9d1d9">
<img alt="Built with Tauri v2" src="https://img.shields.io/badge/Tauri%20v2-2d333b?style=flat-square&logo=tauri&logoColor=c9d1d9">
<img alt="Version 0.1.0 preview" src="https://img.shields.io/badge/v0.1.0%20preview-2d333b?style=flat-square">

</div>

<br>

<img src="docs/assets/screenshots/globe.jpg" alt="Barracudask showing the Atlantic bluefin tuna: its documented migration from the Gulf of Mexico along the US coast, across the Atlantic to the Bay of Biscay and into the Mediterranean, with the species list on the left and the fish specialist on the right" width="100%">

<br>

<table>
<tr><td width="28%" valign="top"><b>An agent that shows its work</b></td><td valign="top">Ask in plain words. The specialist calls real tools, you watch each step, and the globe moves to what it found: a route, a coastline's fish, the waves at a spot.</td></tr>
<tr><td width="28%" valign="top"><b>Every fish on Earth</b></td><td valign="top">25 hand-checked species work offline. Any other fish is one search away, with live records from GBIF and OBIS and a photo from Wikipedia.</td></tr>
<tr><td width="28%" valign="top"><b>Real places, real data</b></td><td valign="top">Records are drawn exactly where they were logged. Curated catch spots are checked against a land map, so sea fish sit in the sea. The agent never makes up coordinates.</td></tr>
<tr><td width="28%" valign="top"><b>Today's water</b></td><td valign="top">Waves, swell, sea temperature, current, wind, sunrise, sunset and moon phase for any spot, from Open-Meteo.</td></tr>
<tr><td width="28%" valign="top"><b>Your keys, your machine</b></td><td valign="top">No account, no server, no tracking. Thirteen AI providers on your own keys, or Ollama for a specialist that runs with no signal at all.</td></tr>
</table>

## What you can ask

| You ask | The specialist | The globe |
| --- | --- | --- |
| *Show me the bluefin tuna's migration* | Reads the atlas entry | Flies over and draws the documented route |
| *What can I catch near Hurghada?* | Finds the place, lists the fish recorded there | Outlines the searched area |
| *How is the water in the Florida Keys right now?* | Reads waves, wind, sea temperature, moon | Pins the spot |
| *Where are lionfish seen in August?* | Looks up live records, filters to August | Shows every August record |
| *Is the European eel endangered?* | Answers from the atlas, with its IUCN status | Draws its journey to the Sargasso Sea |

## The fish specialist

The specialist is an agent, not a chat box. It has ten tools and decides which to use:

- **show_fish** and **lookup_species** draw a fish on the globe and hand the model the facts: size, depth, temperature, status, baits, season, records by month and the countries with most records.
- **find_place**, **fish_near** and **fishing_conditions** turn a place name into coordinates, the fish recorded around it, and its sea and weather right now.
- **search_species**, **mark_spots**, **show_month**, **fly_to** and **reset_globe** narrow a name, pin places, filter records and move the camera.

Around the model, the app keeps the run honest:

- **You see every step.** Each tool appears in the chat as it runs, then a check or a warning.
- **Stop works at once.** Press Stop or Escape and the run ends.
- **It fails over.** If a provider is down, rate-limited or refuses a key, the next provider you have a key for answers, and the reply says so.
- **Its models stay current.** Unless you pick one, the app reads each provider's live model list and chooses a current model, and picks again if a model is retired.
- **It works with small models too.** A model that cannot call tools gets a simpler protocol automatically, and the globe still follows.
- **It has rules.** Answer from tool results, name the source, say when a route is approximate, mention threatened species and local fishing rules, and never invent a coordinate.

With no provider at all, a local mode still shows any atlas fish and looks up any other fish live.

<img src="docs/assets/screenshots/live.jpg" alt="Live records for the great barracuda: its photo and summary in the details panel, and real sighting records drawn around Florida, the Bahamas and the Caribbean" width="100%">

## Accurate by design

- **Facts from the sources.** Sizes and weights follow FishBase, conservation status follows the IUCN Red List.
- **Coordinates checked.** `npm run check` tests every curated catch spot and route point of a sea or sea-run fish against the app's own land map. Lake fish and river points are marked as such.
- **Records drawn as recorded.** Live dots are never moved or snapped. Records at (0, 0), a common placeholder, are dropped.
- **No guessed migrations.** Monthly record centres mostly follow where people fish and log sightings, not where fish swim, so the app does not draw routes from them. Documented routes come from the atlas; for every other fish you see the records and can filter them by month.
- **The right fish for a common name.** "Pike" means *Esox lucius*, not a pike killifish: common-name matches are ranked by how exactly the name fits and by how many records each species has.

## Install

**macOS (Apple Silicon).** Download the DMG from the [releases page](https://github.com/Hash-7777/Barracudask/releases) and drag Barracudask to Applications. The preview is not notarised: on first launch, right-click the app, choose **Open**, then **Open** again. If macOS still refuses:

```bash
xattr -dr com.apple.quarantine /Applications/Barracudask.app
```

**Windows, Linux and Intel Macs.** Build from source, below.

Then open **Settings**, pick a provider, paste a key, press **Test**. Groq, Gemini, Cerebras, Mistral and OpenRouter have free tiers. For a fully offline specialist, install [Ollama](https://ollama.com), pull a model that calls tools (for example `qwen3` or `llama3.1`), and choose **Ollama** in Settings.

<details>
<summary><b>Build from source</b></summary>

<br>

```bash
git clone https://github.com/Hash-7777/Barracudask.git
cd Barracudask
npm install
npm run tauri dev      # develop
npm run tauri build    # package
```

Needs Node 18+ and Rust via `rustup`, plus the Tauri v2 system libraries for your platform. Before a pull request, run what CI runs:

```bash
npm run check                                     # atlas, agent, privacy and style checks
cargo test --manifest-path src-tauri/Cargo.toml   # Rust tests
```

Tauri v2 · Rust · vanilla JavaScript with no bundler, served as written · globe.gl and Three.js.
[Architecture](docs/ARCHITECTURE.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

</details>

## Providers

| Kind | Providers |
| --- | --- |
| Free tiers | Groq · Google Gemini · Cerebras · Mistral · OpenRouter |
| Paid | OpenAI · Anthropic · DeepSeek · Together AI · Moonshot (Kimi) · SambaNova · NVIDIA |
| On your computer | Ollama, and other local model apps on ports 1234 and 8080 |

Choose **Automatic** and the first provider with a key answers, with the others as failover. SambaNova and NVIDIA refuse requests made from a web page, so the app sends theirs itself, to fixed addresses only.

## Privacy, stated plainly

- **No Barracudask server.** Requests go from your computer straight to the services you use, and every allowed address is listed in the app's Content Security Policy.
- **Keys stay local,** in the app's own storage, and go only to the provider they belong to. They are not encrypted beyond your user account.
- **The usage log holds numbers only:** time, model and token counts, in `~/.barracudask/usage.jsonl`. Never what you asked or what was answered.
- **Offline means offline.** Set connectivity to Offline and the app uses only the built-in atlas and your local model.

Details in [SECURITY.md](SECURITY.md).

## FAQ

**Is it free?** Yes, Apache-2.0. You pay your AI provider directly, or nothing with a free tier or a local model.

**Does it work without internet?** The 25 atlas species, the globe and a local model do. Live records, places and conditions need a connection.

**Which systems?** macOS on Apple Silicon is built and used. Windows and Linux build from source; the layout also adapts to phone-sized screens, and mobile builds are planned.

**Is it finished?** No. 0.1.0 is a preview: expect rough edges, and please report them.

**Where does the data come from?** [GBIF](https://www.gbif.org), [OBIS](https://obis.org), [Wikipedia](https://www.wikipedia.org), [Open-Meteo](https://open-meteo.com), and for the atlas, FishBase and the IUCN Red List. Earth imagery: Solar System Scope (CC BY 4.0).

<br>

<div align="center">

[Releases](https://github.com/Hash-7777/Barracudask/releases) · [Report a bug](https://github.com/Hash-7777/Barracudask/issues/new/choose) · [Architecture](docs/ARCHITECTURE.md) · [Changelog](CHANGELOG.md)

</div>
