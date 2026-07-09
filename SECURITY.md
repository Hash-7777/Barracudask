# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security vulnerabilities.

Report privately through GitHub's **[Report a vulnerability](https://github.com/Hash-7777/Barracudask/security/advisories/new)**
flow (Security → Advisories → Report a vulnerability). Include steps to reproduce, the
affected version or commit, and the impact you observed. You'll get an acknowledgement and
a fix or mitigation plan as quickly as we can manage.

## How Barracudask handles your data

- **API keys stay local.** Provider keys are stored in the app's local storage on your
  machine. They are never uploaded to Barracudask and never written to the repository.
- **Metadata-only usage log.** The optional usage log (`~/.barracudask/usage.jsonl`)
  records token *counts* and model ids only — never prompt or response content.
- **Direct, allow-listed network calls.** The app talks straight to the services you
  configure (AI providers, GBIF, OBIS, Wikipedia, or a local Ollama). Every allowed host is
  pinned in the Content Security Policy in `src-tauri/tauri.conf.json`; there is no wildcard
  host.
- **Offline by choice.** With no provider set and connectivity set to Offline, the app uses
  only bundled data and a local model — no outbound requests.

## For contributors

Never commit secrets — keys, tokens, passphrases, private keys, or `.env` files with real
values. If you believe a secret was committed, report it privately using the flow above so
it can be rotated and purged, rather than opening a public issue.

## Supported versions

Barracudask is pre-1.0; security fixes land on `main` and in the latest release.
