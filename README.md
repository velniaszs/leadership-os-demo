# Leadership OS — local version

A local dashboard for a manager's day: priorities, team, deal radar, delivery risks, a Copilot coach and a Work IQ briefing. The people, avatars, accounts and metrics in this repository are fictional, and the resource links are placeholders.

The browser-only walkthrough is on the `demo-release` branch.

## Run locally

Requires [Node.js 24](https://nodejs.org/) and npm.

```sh
git clone --branch local-version https://github.com/velniaszs/leadership-os-demo.git
cd leadership-os-demo
npm ci
npm start
```

Open **http://127.0.0.1:4317/** on the same machine, or **http://127.0.0.1:4317/#teaser** for the presentation view.

## Optional connections

- **Coach:** requires a signed-in GitHub Copilot account on this machine.
- **Briefing (Personal mode):** requires the Microsoft Work IQ plugin in Copilot. It reads your own calendar, mail and Teams chats.
- **Links:** edit `data/resource-registry.csv` and add each hostname to `hosts` in `server/index.mjs`.

Demo edits and optional private meeting notes (`profile.json`) are stored outside the repository, in `%LOCALAPPDATA%\LeadershipOS` on Windows. Do not commit real names, photos, internal links or customer data: this repository is public.
