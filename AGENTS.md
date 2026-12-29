# Bancamos

Mobile-only party game: a phrase shows up, everyone votes "banco" or "no banco" on their own phone, and the result is revealed after 10 seconds or once everybody voted.

A game lasts 10 rounds and ends with how much each player matched the others. The host can restart the room: same players, same decks, back to the lobby.

## Map

- `src/domain/` pure rules, types, results and the action schema (no I/O).
- `src/server/` Firestore transactions; `src/app/api/room/route.ts` is the only write endpoint.
- `src/client/` Firestore listeners, sound, confetti. `src/components/screens/` one file per phase.
- `src/components/liquid-glass/` vendored (see `THIRD_PARTY.md`); mark local edits with `// bancamos:`.
- `firestore.rules` is deployed by Terraform (`infra/`). Runbook: `docs/DEPLOY.md`.

## Rules

- UI copy: Spanish rioplatense (voseo). Code, comments, commits and tests: English. Conventional Commits.
- Cards live in `content/cartas.json`. They are original: never copy cards, art or branding from the commercial game (Otra Ronda).
- Only the server writes to Firestore. Phones read through security rules, and other players' votes are never readable before the reveal.
- The server never relies on a timer: Cloud Run scales to zero. Phones ask for the reveal and the server checks the deadline.
- Players are guests: Identity Platform anonymous auth plus a table name. No accounts, emails or profiles.
- No game history: votes are deleted on every new card and rooms when the game ends (12 h TTL as a safety net). The only thing kept is `stats/{hash of the text}`: totals of banco and no banco per card, private and without names. Never log names or votes.
- This repository is public: no project secrets, no Terraform plan output in PRs, no cloud credentials for pull requests.
- Liquid Glass only on things that float or slide. Cards stay opaque.
- Region `us-east1`. Never leave costly resources running.

## Test mode

`DEBUG_GAME=true` seats five simulated players in every room and swaps the cards for made-up ones, so one phone is enough. The host's phone tells the server when each bot votes. Test cards and bots never count in `stats`. Production takes the value from the GitHub variable `DEBUG_GAME`.

## Commands

- `pnpm dev`: app plus emulators, with the cards loaded (needs Java 21).
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (domain only, no emulators).
- `pnpm test:ci`: everything, including the server and the security rules against the emulators.
- `DEBUG_GAME=true pnpm dev`: the same in test mode.
- `pnpm stats`: totals per card (usage at the top of `scripts/stats.ts`).
- `pnpm e2e`: a whole game with three phones. `SHOTS=<existing dir> pnpm e2e` also saves screenshots.
- `pnpm pdf` rebuilds the proposal PDF (needs Google Chrome; set `CHROME` to override its path).
