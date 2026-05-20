# SoundForge — Claude Instructions

Read AGENTS.md first for full project context, architecture, and conventions.

---

## Workflow

- Follow TDD: write failing test → verify it fails → implement → verify it passes → commit
- All Playwright tests require the dev server running: `npm run dev`
- Run `npm test` after every change that touches logic or UI
- Use `node check-generate.mjs` for manual end-to-end smoke tests (headed browser)

## What Not To Do

- Never add inline `fetch` calls in components — all API calls belong in `src/api/minimax.js`
- Never commit `.env` — it contains the live Minimax API key
- Never add styles to `src/App.css` — it is legacy and superseded by `src/index.css`
- Never use hardcoded hex colors — use CSS custom properties from `src/index.css`
- Never install new dependencies without asking first

## Security Reminders

- `VITE_MINIMAX_API_TOKEN` is a live secret — never log it, never expose it in error messages
- The app calls Minimax APIs directly from the browser — CORS is allowed by Minimax for browser clients
- Validate all API responses via `base_resp.status_code` before using `data`

## Automated Hooks

These run automatically via `.claude/settings.json`:

| Trigger | Action |
|---|---|
| Edit any `.js` or `.jsx` file | Runs `npm run build` — catches syntax/import errors immediately |
| Run a `git commit` command | Runs `npm run build` — confirms the committed state builds cleanly |

To activate hooks in a new session, open `/hooks` once (reloads config) or restart Claude Code.

## Slash Commands Available

| Command | Purpose |
|---|---|
| `/pr-review` | Review current branch changes before merging |
| `/security-review` | Security-focused review of pending changes |
| `/architecture-review` | Review architectural decisions in current changes |
| `/test` | Run Playwright tests and report results |
| `/check` | Full health check: build + tests |
