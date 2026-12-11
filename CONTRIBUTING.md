# Contributing to Barracudask

Thanks for your interest in improving Barracudask. This guide covers the workflow and the
conventions that keep the codebase clean and easy to maintain.

## Getting set up

You need **Rust** (`cargo`) and **Node**. Then:

```bash
npm install
npm run tauri dev
```

The first run compiles the Rust side once (~a minute). The frontend has **no build step** —
edit files under `src/` and reload.

## Project conventions

- **No bundler, no framework.** The frontend is plain JavaScript on one global namespace,
  `window.HR`. Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) before adding a module —
  especially the script load order in `index.html`.
- **SVG only, no emoji.** All iconography is inline SVG (see `src/js/ui/icons.js`). Do not
  introduce emoji or raster icon fonts.
- **Small, single-purpose files.** Keep the habitat/data/agent split. If a file starts
  doing two jobs, split it.
- **Match the surrounding style.** Two-space indentation, `"use strict"` IIFEs, and the
  same comment density as the file you are editing.
- **Never commit a secret.** API keys live in the app's local storage, never in the repo.
  See [`SECURITY.md`](SECURITY.md).

## Common changes

- **Add a fish** — one object in the matching `src/js/data/fish/*.js` habitat file. Field
  shape is documented in `src/js/data/fish/registry.js`.
- **Add an AI provider** — one entry in `src/js/data/providers.js` plus its host in the CSP
  (`src-tauri/tauri.conf.json`).
- **Add an agent tool** — a definition and a runner in `src/js/agent/tools.js`, plus a line in `describe()`.

Each is a one-file change by design — see the "How to add things" section of the
architecture doc.

## Verifying your change

Install the hooks once per clone, then run what CI runs:

```bash
git config core.hooksPath .githooks
npm run check                                     # atlas, agent, privacy and style checks
cargo test --manifest-path src-tauri/Cargo.toml   # Rust tests
npm run tauri dev                                 # and look at the change in the app
```

`npm run check` covers: every JavaScript file parses; every curated species is well formed
and every sea point is on water; the agent's run in every provider shape; no emoji, no
secrets or private addresses, no one-sided coloured borders; every fetched host is in the
CSP.

## Pull requests

- Branch from `main`, keep each PR to one logical change.
- Write a clear title and description; explain the *why*, not just the *what*.
- Make sure the checks above pass and the app runs.
- By contributing, you agree your work is licensed under the project's
  [Apache License 2.0](LICENSE).

## Reporting bugs & ideas

Use the issue templates — [bug report](.github/ISSUE_TEMPLATE/bug_report.yml) or
[feature request](.github/ISSUE_TEMPLATE/feature_request.yml). For anything
security-related, follow [`SECURITY.md`](SECURITY.md) instead of opening a public issue.
