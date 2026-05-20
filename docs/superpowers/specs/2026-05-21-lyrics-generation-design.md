# Lyrics Generation Feature — Design Spec

**Date:** 2026-05-21  
**Status:** Approved

---

## Overview

Add lyrics generation to SoundForge using the Minimax lyrics API. When the user hits Generate without providing lyrics, the app auto-generates them first, then feeds them into music generation. Users who want control can type their own lyrics via an inline toggle.

---

## User Flow

**Without lyrics (auto-generate):**
1. User types a style prompt, leaves lyrics toggle off (or toggle on but textarea empty)
2. Clicks Generate
3. Step progress appears:
   - "Lyrics generated ✓" (auto-generated from prompt)
   - "Generating music..." (spinner)
   - "Ready to play" (pending until done)
4. Audio player appears when complete

**With user-provided lyrics:**
1. User types a style prompt, toggles on "Add lyrics", types lyrics
2. Clicks Generate
3. Step progress shows only:
   - "Generating music..." (spinner)
   - "Ready to play"
4. Audio player appears when complete

---

## Architecture

### New file: `src/api/minimax.js`

Extracts all Minimax API calls out of `App.jsx` into a dedicated module.

```js
export async function generateLyrics(prompt, token)
export async function generateMusic(prompt, lyrics, token)
```

**`generateLyrics(prompt, token)`**
- `POST https://api.minimax.io/v1/lyrics_generation`
- Body: `{ mode: "write_full_song", prompt }`
- Headers: `Authorization: Bearer {token}`, `Content-Type: application/json`
- Checks `base_resp.status_code === 0`, throws `base_resp.status_msg` on failure
- Returns the lyrics string from the response

**`generateMusic(prompt, lyrics, token)`**
- `POST https://api.minimax.io/v1/music_generation`
- Body: `{ model: "music-2.6", prompt, lyrics, audio_setting: { sample_rate: 44100, bitrate: 256000, format: "mp3" } }`
- Checks `base_resp.status_code === 0`, throws on failure
- Decodes hex audio → `Blob` → returns object URL string

Both functions throw a plain `Error` with a human-readable message on any failure (API error, network error, malformed response). The caller surfaces this via the existing error banner.

---

## App.jsx Changes

### State additions

| State | Type | Purpose |
|---|---|---|
| `lyrics` | `string` | User-typed lyrics (empty = auto-generate) |
| `showLyrics` | `boolean` | Controls toggle / textarea visibility |
| `step` | `string` | Replaces `generating` boolean |

**`step` values:** `'idle' \| 'generating-lyrics' \| 'generating-music' \| 'done'`

The `generating` boolean is removed and replaced by `step !== 'idle'`.

### UI additions

**In the prompt card**, below the style textarea:

```
[toggle] Add lyrics          leave empty to auto-generate
[ lyrics textarea — shown only when toggle is on          ]
```

- Toggle off (default): textarea hidden, hint text not shown
- Toggle on: textarea appears with placeholder "Write your own lyrics, or leave empty to auto-generate"
- Generate button disabled when `step !== 'idle'`

**Step progress section** (replaces the existing spinner, shown when `step !== 'idle'`):

```
○ Lyrics generated       ← shown only when auto-generating; ✓ when step passes
○ Generating music...    ← spinner while active, ✓ when done  
○ Ready to play          ← pending until done
```

When user provides lyrics, the "Lyrics generated" step is omitted entirely.

### Generate function logic

```
generateMusic():
  if lyrics.trim() is empty:
    step = 'generating-lyrics'
    lyrics = await generateLyrics(prompt, API_TOKEN)

  step = 'generating-music'
  audioUrl = await generateMusic(prompt, lyrics, API_TOKEN)

  setAudioUrl(audioUrl)
  audioRef.current.src = audioUrl
  step = 'done'   // triggers player section to appear
```

On any error: set error message, reset step to `'idle'`.

---

## API Response Shape (lyrics endpoint)

The lyrics API response shape needs to be confirmed on first call. Expected pattern based on Minimax conventions:

```json
{
  "data": { "lyrics": "Verse 1: ..." },
  "base_resp": { "status_code": 0, "status_msg": "success" }
}
```

The `generateLyrics` function should log the full response on first integration so the actual shape can be verified and handled correctly.

---

## Error Handling

| Scenario | Behaviour |
|---|---|
| Lyrics API fails | Error banner: API's `status_msg`. Step resets to `idle`. |
| Music API fails after lyrics generated | Error banner. Step resets. Auto-generated lyrics are discarded. |
| Empty prompt | Generate button remains disabled (existing behaviour). |
| API token missing | Existing "token not configured" error fires before any API call. |

---

## Testing

Three new Playwright tests in `tests/app.spec.js`:

1. **Lyrics toggle shows/hides textarea** — toggle on → textarea visible; toggle off → hidden
2. **Step progress shows both steps when no lyrics provided** — mock or skip actual API; verify "Lyrics generated" and "Generating music" steps render
3. **Step progress skips lyrics step when lyrics provided** — type lyrics, generate, verify only "Generating music" step appears

Existing tests (page load, button disabled/enabled) remain unchanged.
