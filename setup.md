# Setup record

Recorded Tue 8 Dec 2026 on Windows 11 Home (10.0.26300).

## Tool versions
| Tool | Version | Status |
|------|---------|--------|
| Git | 2.50.1.windows.1 | installed |
| Node.js | v24.13.0 | installed (24 LTS line) |
| npm | 11.6.2 | installed |
| Python | 3.12.10 | installed |
| Docker | 29.8.0, build 88096ef | installed |
| Next.js | 16.5.1 | project dependency |
| TypeScript | 5.9.3 | project dependency |
| Claude Code CLI | — | **not on PATH**; install pending |
| Codex CLI | — | **not on PATH**; install pending |
| GitHub CLI | — | **not on PATH**; install pending |
| Android Studio / emulator | — | not checked yet |

## Git identity
`user.name` is set. `user.email` is currently a personal address; switch to the company email
once issued (`git config --global user.email "<company email>"`).

## Project creation
```
npx create-next-app@latest fitsol-web-lab --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-npm --yes
```

## Verification (8 Dec)
| Check | Command | Result |
|-------|---------|--------|
| Lint | `npm run lint` | pass, no warnings |
| Typecheck | `npm run typecheck` | pass |
| Build | `npm run build` | pass (static routes `/`, `/_not-found`) |
| Dev server | `npm run dev` | starter page renders at http://localhost:3000 |

## Outstanding
- Install Claude Code CLI, Codex CLI and GitHub CLI; record versions here.
- Create the private GitHub repo under the company organisation and push.
- Mobile lab (`fitsol-mobile-lab`) and `npx expo-doctor`, scheduled for Thu 10 Dec.

## Known issue
The workspace is inside OneDrive. Syncing `node_modules` can cause slow installs or file-lock
errors; if that happens, move the repos to a non-synced folder such as `C:\dev`.
