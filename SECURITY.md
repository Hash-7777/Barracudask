# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for a security problem. Report it privately through
GitHub's [Report a vulnerability](https://github.com/Hash-7777/Barracudask/security/advisories/new)
flow, with steps to reproduce, the version or commit, and what you saw.

## How Barracudask handles your data

- **No Barracudask server and no telemetry.** Every request goes from your computer to a
  service you use: your AI provider, GBIF, OBIS, Wikipedia, Open-Meteo, or a local model.
- **Every allowed address is listed** in the Content Security Policy in
  `src-tauri/tauri.conf.json`, with no wildcard host. A local model app is reached on
  this computer, or on port 11434 of a host you set.
- **Two providers go through the app.** SambaNova and NVIDIA refuse requests made from a
  web page, so the app sends those itself, only to their fixed addresses.
- **API keys** are stored in the app's local storage on your computer and sent only to the
  provider they belong to. They are not encrypted beyond the protection of your user
  account.
- **The usage log** (`~/.barracudask/usage.jsonl`) holds time, model and token counts,
  never a question or an answer.
- **What a model or a live source writes is shown as text.** It is escaped before it
  reaches the page, so it cannot become markup.
- **Offline mode** uses only the built-in atlas and a local model.

## For contributors

Never commit a key, token, passphrase, private key or `.env` file with real values. The
pre-commit hook and `npm run check` look for key shapes and private network addresses.
If you think a secret was committed, report it privately so it can be rotated.

## Supported versions

Barracudask is pre-1.0. Fixes land on `main` and in the latest release.
