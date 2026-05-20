# SoundForge — Agent Context

SoundForge is a browser-based music generation app powered by the Minimax API. Users describe a track style, optionally write lyrics, and the app generates an MP3 using Minimax's music generation model.

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 18 + Vite |
| Styling | Plain CSS with CSS custom properties (`src/index.css`) |
| API | Minimax (`/v1/lyrics_generation`, `/v1/music_generation`) |
| Tests | Playwright E2E (`tests/app.spec.js`) |
| Runtime | Node 26, macOS |

---

## Project Structure

```
src/
  api/minimax.js       # All Minimax API calls (generateLyrics, generateMusic)
  App.jsx              # Single-component React app — state, UI, orchestration
  App.css              # Legacy CSS file (superseded by index.css — do not add styles here)
  index.css            # Active CSS — design tokens + all component styles
  main.jsx             # React entry point
tests/
  app.spec.js          # Playwright E2E tests
public/
  favicon.svg          # Wave icon favicon
docs/
  superpowers/
    specs/             # Design specs from brainstorming sessions
    plans/             # Implementation plans
.claude/
  commands/            # Custom slash commands for this project
  settings.local.json  # Project-level Claude Code permissions
```

---

## Development Commands

```bash
npm run dev      # Start Vite dev server at http://localhost:5173
npm test         # Run Playwright E2E tests (requires dev server running)
npm run build    # Production build to dist/
npm run preview  # Preview production build
```

---

## Architecture

**Single component:** `App.jsx` contains all state and UI. It imports API functions from `src/api/minimax.js` and orchestrates a two-step generation flow.

**Generation flow:**
1. User fills style prompt (required) and optionally adds lyrics via a toggle
2. On Generate click:
   - If no lyrics → call `generateLyrics(prompt, token)` first (step 1)
   - Call `generateMusic(prompt, lyrics, token)` (step 2)
3. Music API returns hex-encoded MP3 → decoded to `Blob` → `URL.createObjectURL` → audio player

**Step state machine:** `step` ∈ `{ 'idle', 'generating-lyrics', 'generating-music' }` drives button state and progress UI.

**API module (`src/api/minimax.js`):**
- `generateLyrics(prompt, token)` → string (lyrics text)
- `generateMusic(prompt, lyrics, token)` → string (blob object URL)
- Both check `base_resp.status_code === 0` and throw with `status_msg` on failure

---

## CSS Design Tokens

All colors and fonts come from CSS custom properties defined at `:root` in `src/index.css`:

```
--color-bg              #0f1419   page background
--color-surface         #161b22   card/section background
--color-surface-elevated #1c2128  input background
--color-accent          #0d9488   primary action color (teal)
--color-accent-hover    #0f766e
--color-border          #30363d
--color-text            #e6edf3
--color-text-secondary  #7d8590
--color-error           #da3633
```

Never use hardcoded hex values — always use these tokens.

---

## API Details

**Auth:** `Authorization: Bearer <token>` — token from `VITE_MINIMAX_API_TOKEN` in `.env`

**Lyrics generation:**
```
POST https://api.minimax.io/v1/lyrics_generation
{ "mode": "write_full_song", "prompt": "..." }
→ { "data": { "lyrics": "..." }, "base_resp": { "status_code": 0 } }
```

**Music generation:**
```
POST https://api.minimax.io/v1/music_generation
{ "model": "music-2.6", "prompt": "...", "lyrics": "...",
  "audio_setting": { "sample_rate": 44100, "bitrate": 256000, "format": "mp3" } }
→ { "data": { "audio": "<hex-encoded-mp3>" }, "base_resp": { "status_code": 0 } }
```

---

## Testing

Playwright E2E tests in `tests/app.spec.js`. Tests use `page.route()` to mock Minimax API calls — no real API key needed for tests.

Run: `npm test` (dev server must be running on port 5173).

Key selectors:
- `#music-prompt` — style prompt textarea
- `#lyrics-input` — lyrics textarea (only visible when toggle is on)
- `.lyrics-toggle` — the toggle element
- `.step-lyrics` — lyrics generation step in progress UI
- `.step-music` — music generation step in progress UI
- `.player-section` — audio player (appears after successful generation)
- `.status-section.error` — error banner

---

## Conventions

- No hardcoded CSS values — use design tokens
- No comments unless the WHY is non-obvious
- All API calls go through `src/api/minimax.js` — never inline `fetch` in components
- Follow TDD: write failing test, verify it fails, implement, verify it passes
- Never commit `.env` — it contains the live API key
- `check-generate.mjs` is a diagnostic script, not a formal test — run manually when needed
