# Leadership OS — interactive demo

A browser-based walkthrough of a manager's day. The people, avatars, account examples, metrics and 1:1s are fictional. This is a standalone demo, not a production HR or reporting system.

## Run locally

Install [Node.js 24 LTS](https://nodejs.org/) with npm, and use a current version of Edge, Chrome, Firefox or Safari. Install [Git](https://git-scm.com/downloads) for the clone command, or use **Code → Download ZIP**, extract the folder and open a terminal there.

```sh
git clone https://github.com/velniaszs/leadership-os-demo.git
cd leadership-os-demo
npm ci
npm start
```

For a ZIP, run just the last two commands. Open **[http://127.0.0.1:4173/](http://127.0.0.1:4173/)** on the same machine. Keep the terminal running; press Ctrl+C to stop. Use `npm start` to launch it again.

**No plugins, enterprise accounts, API keys, database, AI subscription or app registration are required.** The install downloads npm packages. The built demo uses local assets, not external services. Do not enter real personnel, financial or customer data.

## Two-minute walkthrough

1. Start on **Today**. Expand the 20 cards, change a priority, search for a deadline or add your own checklist. **Reset** or reload restores the original walkthrough.
2. Switch **My team** between Loop and Training. Open a profile to review example actions, training deadlines and an editable 1:1 agenda. The first profile includes a simulated Loop checklist.
3. Explore **Deal radar**, **DME risks** and **Performance**. Compare monthly metrics and save a mitigation.
4. Open **[Decision lab](http://127.0.0.1:4173/?lab)** to try simulated source access, pin reports, save decisions, prepare drafts and record outcomes. The lab saves changes in this browser's local storage. Clear site data for this origin to remove them.

AI suggestions are scripted. Calendar files, text and Markdown downloads are local; nothing is sent or scheduled automatically. Importing a calendar file in a separate app is a manual action.

## Development and troubleshooting

- `npm run dev` starts the Vite development server. Use the URL printed by Vite.
- `npm run build` type-checks the project and builds `dist/`. Do not open `index.html` directly.
- If npm is missing, reopen your terminal after installing Node and check `node -v` and `npm -v`. If PowerShell blocks `npm.ps1`, use `npm.cmd ci` and `npm.cmd start`.
- If port 4173 is busy, stop the previous preview or run `npm run dev`. The lab is at `/?lab` on that server.
- On a managed device, use your organization's approved npm registry. No private feed or credentials are included.
