# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-11

First public preview. Still under development, not a stable release.

### Added
- The fish specialist is now an agent with ten tools: show an atlas fish, look up any fish
  live, search species, find a place, list the fish recorded near a place, read sea and
  weather conditions, pin spots, filter records by month, move the camera, reset.
- Native tool calling for OpenAI-compatible providers, Anthropic, Gemini and Ollama, with
  each step shown in the chat as it runs, and a Stop button (Escape).
- Failover to the next provider with a key, and automatic choice of a current model from
  each provider's live list.
- A text protocol for models without tool calling, chosen automatically.
- Live sea and weather conditions and moon phase for any spot (Open-Meteo), place search,
  and the fish recorded around a coast (OBIS).
- Live records by month: exact monthly counts across all records, and a month filter.
- The great barracuda joins the atlas (25 species).
- SambaNova and NVIDIA work again, sent by the app to fixed addresses.
- Settings: Automatic provider, Test, a link to get a key, model list.
- Checks: atlas against the land map, agent run per provider shape, no emoji, no secrets,
  no one-sided borders, CSP coverage; pre-commit and commit-msg hooks.

### Changed
- Live records are drawn exactly where they were recorded, never moved.
- Live species no longer get routes guessed from monthly record centres, which followed
  observers rather than fish.
- Common names resolve to the species people mean, ranked by exactness and record count.
- Live data requests are fewer, queued, retried after rate limits, and cached.
- Corrected Atlantic bluefin tuna size (458 cm, 684 kg) and brown trout weight (50 kg).
- Corrected coordinates for the Strait of Gibraltar, the bluefin's Balearic spawning
  grounds, the swordfish's Caribbean spawning waters, the Hudson River, and the brown
  trout, largemouth bass, Nile perch, northern pike and common carp hotspots.
- Gemini keys travel in a header, not in the address.

### Fixed
- Each question was sent to the model twice.
- Text from live sources and models is escaped before it is shown.
- A personal network address was removed from the Ollama presets.
- Phone-width layout keeps every top-bar control on screen.

## [0.0.2] - 2026-07-10 (unreleased build)

### Added
- The original, hand-drawn Barracudask barracuda logo wired through the app UI, the splash,
  and the full app-icon set (desktop `.icns` / `.ico` / PNGs plus iOS and Android launcher
  icons). The app icon is a premium rounded squircle with the barracuda enlarged so it
  reads clearly at small sizes.
- The intro splash no longer auto-opens — it waits for a click / Enter / Space — and holds
  its title hidden until the display font has loaded, so it no longer flickers between two
  fonts. Its contents are unselectable, and the window can be dragged from the splash just
  like from the top bar.
- Window size is now remembered in logical (scale-independent) pixels, fixing the window
  re-opening tiny after last being used on a second screen with a different display scale;
  the desktop minimum size was also restored to a sane floor so it can never open cramped.
- Responsive layout: below 860px the three-column workspace becomes a full-bleed globe with
  slide-in species and chat drawers, with iOS safe-area insets.
- iOS and Android bundle targets declared in the Tauri config (mobile-ready).
- Premium README with hand-built SVG art (hero banner, architecture and action-protocol
  diagrams) and full contributor docs: `docs/ARCHITECTURE.md`,
  `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue/PR templates, and CI.
- Land/water awareness (`js/geo.js` + a compact bundled land mask): marine and sea-run
  species now have their catch spots and migration waypoints snapped off any land they
  landed on and into the nearest water, while pure freshwater residents are left in their
  lakes and rivers. Live GBIF/OBIS records that spilled onto a coastline are pulled back
  into the sea.

### Changed
- Premium globe rendering: migration routes are now layered glowing arcs (a saturated glow
  halo plus a bright animated flow) that lift higher over long ocean crossings so they read
  clearly against the bright day map, and catch spots pulse with layered sonar rings, with a
  gentle cyan pulse over clusters of live records.
- Live lookups now augment the atlas instead of contradicting it: for a species that is in
  the curated set, the clean documented route is drawn with the live records on top, rather
  than replacing it with a noisier estimate. Estimated routes for other species are drawn
  only when every waypoint sits in the water and the path reads as a regional migration
  (not a global scatter of records averaging onto a continent).
- Migration routes are now clean, flat, surface-hugging lines with a slow, gentle running
  dash — no glow tube around them.
- The globe is now a full-window layer with the side panels floating on top as glass
  overlays. Collapsing a panel reveals more of the globe and never shifts or resizes it
  (previously the globe jumped and left an empty gap).
- Night imagery is a new lit night-earth (dim blue oceans, visible continents, glowing city
  lights) instead of a near-black map, rendered at 4K so it decodes fast; both textures are
  preloaded to remove the stutter when switching. The day (Blue Marble) map is now the
  default.

### Changed
- Split the 939-line `data/fish.js` into a `data/fish/` package by habitat (pelagic,
  reef-demersal, diadromous, freshwater) plus a `registry.js` of lookups. The catalog now
  browses fish grouped by habitat.
- Extracted the AI provider registry into `data/providers.js` and split the agent into
  `agent/prompt.js` (system prompt + globe-action protocol) and `agent/index.js` (provider
  transport). `HR.agent`'s public surface is unchanged.

## [0.0.1] - 2026-07-07 (unreleased build)

### Added
- Initial Barracudask build: a 3D fishing atlas on a globe.gl earth, an AI fish specialist
  that drives the globe via a JSON action protocol, 24 curated species with documented and
  estimated migration routes, live GBIF/OBIS/Wikipedia lookups, 13 AI providers plus local
  Ollama, and an offline mode with bundled 8K earth textures.
