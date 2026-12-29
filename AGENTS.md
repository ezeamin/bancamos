# Bancamos

Mobile-only party game: a phrase shows up, everyone votes "banco" or "no banco" on their own phone, and the result is revealed after 10 seconds or once everybody voted.

Status: design proposal under review. There is no app code yet. Source of truth: [`docs/design/bancamos-propuesta.pdf`](docs/design/bancamos-propuesta.pdf).

## Rules

- UI copy: Spanish rioplatense (voseo). Code, comments, commits and tests: English. Conventional Commits.
- Cards live in `content/cartas.json`. They are original: never copy cards, art or branding from the commercial game (Otra Ronda).
- Only the server writes to Firestore. Phones read through security rules, and other players' votes are never readable before the reveal.
- The server never relies on a timer: Cloud Run scales to zero. Phones ask for the reveal and the server checks the deadline.
- Players are guests: Firebase anonymous auth plus a table name. No accounts, emails or profiles.
- No game history: votes are deleted on every new card and rooms when the game ends (12 h TTL as a safety net). Never log names or votes.
- This repository is public: no project secrets, no Terraform plan output in PRs, no cloud credentials for pull requests.
- Liquid Glass only on things that float or slide. Cards stay opaque.
- Region `us-east1`. Never leave costly resources running.

## Commands

- `node docs/design/src/build.mjs` rebuilds the proposal PDF (needs Google Chrome; set `CHROME` to override its path).
