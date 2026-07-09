# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

## [0.1.0]

### Added
- Initial Barracudask build: a 3D fishing atlas on a globe.gl earth, an AI fish specialist
  that drives the globe via a JSON action protocol, 24 curated species with documented and
  estimated migration routes, live GBIF/OBIS/Wikipedia lookups, 13 AI providers plus local
  Ollama, and an offline mode with bundled 8K earth textures.
