# Release

_Staging target not yet approved._ Record: environment, URL, env vars set (names only), migration
steps, smoke tests, rollback instructions.

## CI
GitHub Actions workflow `.github/workflows/ci.yml` (Node 24, Ubuntu): `npm ci` → lint →
typecheck → test → build. Runs on pull requests and pushes to master, read-only token.
