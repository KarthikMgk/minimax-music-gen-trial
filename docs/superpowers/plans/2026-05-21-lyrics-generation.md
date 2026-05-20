# Lyrics Generation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When a user clicks Generate without providing lyrics, auto-generate lyrics via the Minimax lyrics API and feed them into music generation, showing a two-step progress indicator throughout.

**Architecture:** Extract all Minimax API calls into `src/api/minimax.js`. Update `App.jsx` to add a collapsible lyrics toggle, replace the `generating` boolean with a `step` state (`'idle' | 'generating-lyrics' | 'generating-music'`), and orchestrate lyrics → music when no lyrics are provided.

**Tech Stack:** React 18, Vite, Minimax API (`/v1/lyrics_generation`, `/v1/music_generation`), Playwright E2E tests.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `src/api/minimax.js` | Create | All Minimax API calls: `generateLyrics`, `generateMusic` |
| `src/App.jsx` | Modify | State, UI, orchestration |
| `src/index.css` | Modify | Toggle + step progress styles |
| `tests/app.spec.js` | Modify | Fix selector + 3 new tests |

---

### Task 1: Fix existing test selector (prep for second textarea)

**Files:**
- Modify: `tests/app.spec.js`

The existing test uses `page.locator('textarea')` which will match both textareas once lyrics is added. Fix it now.

- [ ] **Step 1: Update `tests/app.spec.js`**

Replace the full file contents:

```js
import { test, expect } from '@playwright/test';

test('page loads with heading and prompt input', async ({ page }) => {
  await page.goto('http://localhost:5173');

  await expect(page.locator('h1')).toHaveText('SoundForge');
  await expect(page.locator('#music-prompt')).toBeVisible();
  await expect(page.locator('button', { hasText: 'Generate' })).toBeVisible();
});

test('generate button is disabled when prompt is empty', async ({ page }) => {
  await page.goto('http://localhost:5173');

  const button = page.locator('button', { hasText: 'Generate' });
  await expect(button).toBeDisabled();
});

test('generate button enables when prompt is typed', async ({ page }) => {
  await page.goto('http://localhost:5173');

  const promptInput = page.locator('#music-prompt');
  const button = page.locator('button', { hasText: 'Generate' });

  await promptInput.fill('Upbeat jazz with saxophone');
  await expect(button).toBeEnabled();
});
```

- [ ] **Step 2: Run — must still pass**

```bash
npm test -- --reporter=line
```

Expected: `3 passed`

- [ ] **Step 3: Commit**

```bash
git add tests/app.spec.js
git commit -m "test: use #music-prompt selector ahead of second textarea"
```

---

### Task 2: Write failing tests for lyrics toggle

**Files:**
- Modify: `tests/app.spec.js`

- [ ] **Step 1: Append two tests to `tests/app.spec.js`**

```js
test('lyrics textarea is hidden on load', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await expect(page.locator('#lyrics-input')).not.toBeVisible();
});

test('clicking lyrics toggle shows lyrics textarea', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.locator('.lyrics-toggle').click();
  await expect(page.locator('#lyrics-input')).toBeVisible();
});
```

- [ ] **Step 2: Run — new tests must fail**

```bash
npm test -- --reporter=line
```

Expected: `3 passed, 2 failed` — `#lyrics-input` not found.

- [ ] **Step 3: Commit**

```bash
git add tests/app.spec.js
git commit -m "test: add failing tests for lyrics toggle"
```

---

### Task 3: Create `src/api/minimax.js`

**Files:**
- Create: `src/api/minimax.js`

- [ ] **Step 1: Create the file**

```js
const MUSIC_URL = 'https://api.minimax.io/v1/music_generation'
const LYRICS_URL = 'https://api.minimax.io/v1/lyrics_generation'

export async function generateLyrics(prompt, token) {
  const response = await fetch(LYRICS_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ mode: 'write_full_song', prompt }),
  })
  if (!response.ok) throw new Error(`API error: ${response.status}`)
  const data = await response.json()
  if (data.base_resp?.status_code !== 0) {
    throw new Error(data.base_resp?.status_msg || 'Lyrics API error')
  }
  const lyrics = data.data?.lyrics ?? data.data?.text
  if (!lyrics) throw new Error('Invalid response: missing lyrics data')
  return lyrics
}

export async function generateMusic(prompt, lyrics, token) {
  const response = await fetch(MUSIC_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'music-2.6',
      prompt,
      lyrics,
      audio_setting: { sample_rate: 44100, bitrate: 256000, format: 'mp3' },
    }),
  })
  if (!response.ok) throw new Error(`API error: ${response.status}`)
  const data = await response.json()
  if (data.base_resp?.status_code !== 0) {
    throw new Error(data.base_resp?.status_msg || 'Music API error')
  }
  if (!data.data?.audio) throw new Error('Invalid response: missing audio data')
  const hex = data.data.audio
  const bytes = new Uint8Array(hex.match(/.{1,2}/g).map(b => parseInt(b, 16)))
  const blob = new Blob([bytes], { type: 'audio/mp3' })
  return URL.createObjectURL(blob)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/api/minimax.js
git commit -m "feat: add minimax API module with generateLyrics and generateMusic"
```

---

### Task 4: Add lyrics toggle UI + state to App.jsx

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/index.css`

- [ ] **Step 1: Add `lyrics` and `showLyrics` state**

In `App.jsx`, after `const [error, setError] = useState(null)` (currently line 48), add:

```js
const [lyrics, setLyrics] = useState('')
const [showLyrics, setShowLyrics] = useState(false)
```

- [ ] **Step 2: Add toggle + lyrics textarea to the prompt section JSX**

In `App.jsx`, find the `<div className="prompt-actions">` block inside `<section className="prompt-section">`. Insert the following immediately **before** that div:

```jsx
        <div className="lyrics-toggle" onClick={() => setShowLyrics(v => !v)}>
          <span className={`toggle-switch${showLyrics ? ' on' : ''}`} />
          <span className="toggle-label">Add lyrics</span>
          {!showLyrics && (
            <span className="toggle-hint">leave empty to auto-generate</span>
          )}
        </div>

        {showLyrics && (
          <textarea
            id="lyrics-input"
            className="lyrics-textarea"
            placeholder="Write your own lyrics, or leave empty to auto-generate"
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            disabled={generating}
          />
        )}
```

- [ ] **Step 3: Append toggle + lyrics CSS to `src/index.css`**

```css
/* Lyrics toggle */
.lyrics-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  padding: 0.5rem 0;
  margin-top: 0.5rem;
  user-select: none;
}

.toggle-switch {
  width: 32px;
  height: 18px;
  background: var(--color-border);
  border-radius: 9px;
  position: relative;
  transition: background 0.2s;
  flex-shrink: 0;
}

.toggle-switch::after {
  content: '';
  width: 12px;
  height: 12px;
  background: var(--color-text-secondary);
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: transform 0.2s, background 0.2s;
}

.toggle-switch.on {
  background: var(--color-accent);
}

.toggle-switch.on::after {
  background: white;
  transform: translateX(14px);
}

.toggle-label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.toggle-hint {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
  opacity: 0.6;
  margin-left: auto;
}

.lyrics-textarea {
  width: 100%;
  min-height: 80px;
  padding: 0.75rem;
  background: var(--color-surface-elevated);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 0.9375rem;
  font-family: var(--font-family);
  color: var(--color-text);
  resize: vertical;
  transition: border-color 0.15s;
  margin-top: 0.75rem;
}

.lyrics-textarea::placeholder {
  color: var(--color-text-secondary);
  opacity: 0.6;
}

.lyrics-textarea:focus {
  outline: none;
  border-color: var(--color-accent);
}

.lyrics-textarea:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
```

- [ ] **Step 4: Run tests — toggle tests must now pass**

```bash
npm test -- --reporter=line
```

Expected: `5 passed`

- [ ] **Step 5: Commit**

```bash
git add src/App.jsx src/index.css
git commit -m "feat: add lyrics toggle UI to prompt card"
```

---

### Task 5: Write failing tests for step progress and auto-lyrics flow

**Files:**
- Modify: `tests/app.spec.js`

- [ ] **Step 1: Append three tests to `tests/app.spec.js`**

```js
test('shows lyrics and music steps when generating without lyrics', async ({ page }) => {
  await page.route('**/v1/lyrics_generation', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: { lyrics: 'La la la, the sun goes down' },
        base_resp: { status_code: 0, status_msg: 'success' },
      }),
    })
  })
  await page.route('**/v1/music_generation', async route => {
    await new Promise(r => setTimeout(r, 600))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: { audio: '494433' },
        base_resp: { status_code: 0, status_msg: 'success' },
      }),
    })
  })

  await page.goto('http://localhost:5173')
  await page.locator('#music-prompt').fill('Indie folk, melancholic')
  await page.locator('button', { hasText: 'Generate' }).click()

  await expect(page.locator('.step-lyrics')).toBeVisible({ timeout: 3000 })
  await expect(page.locator('.step-music')).toBeVisible({ timeout: 3000 })
})

test('shows only music step when user provides lyrics', async ({ page }) => {
  await page.route('**/v1/music_generation', async route => {
    await new Promise(r => setTimeout(r, 600))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: { audio: '494433' },
        base_resp: { status_code: 0, status_msg: 'success' },
      }),
    })
  })

  await page.goto('http://localhost:5173')
  await page.locator('#music-prompt').fill('Indie folk, melancholic')
  await page.locator('.lyrics-toggle').click()
  await page.locator('#lyrics-input').fill('Verse 1: Walking in the rain')
  await page.locator('button', { hasText: 'Generate' }).click()

  await expect(page.locator('.step-lyrics')).not.toBeVisible({ timeout: 3000 })
  await expect(page.locator('.step-music')).toBeVisible({ timeout: 3000 })
})

test('shows error banner when lyrics API fails', async ({ page }) => {
  await page.route('**/v1/lyrics_generation', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: null,
        base_resp: { status_code: 1000, status_msg: 'service unavailable' },
      }),
    })
  })

  await page.goto('http://localhost:5173')
  await page.locator('#music-prompt').fill('Indie folk, melancholic')
  await page.locator('button', { hasText: 'Generate' }).click()

  await expect(page.locator('.status-section.error')).toBeVisible({ timeout: 5000 })
  await expect(page.locator('.status-section.error')).toContainText('service unavailable')
})
```

- [ ] **Step 2: Run — new 3 must fail**

```bash
npm test -- --reporter=line
```

Expected: `5 passed, 3 failed` — `.step-lyrics`, `.step-music` not found.

- [ ] **Step 3: Commit**

```bash
git add tests/app.spec.js
git commit -m "test: add failing tests for step progress and auto-lyrics flow"
```

---

### Task 6: Replace `generating` with `step` state + step progress UI

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/index.css`

- [ ] **Step 1: Replace `generating` state with `step` and add `autoLyrics`**

Replace:
```js
const [generating, setGenerating] = useState(false)
```
With:
```js
const [step, setStep] = useState('idle') // 'idle' | 'generating-lyrics' | 'generating-music'
const [autoLyrics, setAutoLyrics] = useState(false)
```

- [ ] **Step 2: Update `disabled` and label references that use `generating`**

In the style `<textarea>`, change `disabled={generating}` → `disabled={step !== 'idle'}`

In the lyrics `<textarea>` added in Task 4, change `disabled={generating}` → `disabled={step !== 'idle'}`

In the Generate `<button>`:
- `disabled={generating || !prompt.trim()}` → `disabled={step !== 'idle' || !prompt.trim()}`
- `{generating ? 'Generating...' : 'Generate'}` → `{step !== 'idle' ? 'Generating...' : 'Generate'}`

- [ ] **Step 3: Replace the spinner section with step progress**

Remove:
```jsx
      {generating && !audioUrl && (
        <section className="status-section fade-in">
          <div className="spinner"></div>
          <p>Creating your track...</p>
        </section>
      )}
```

Replace with:
```jsx
      {(step === 'generating-lyrics' || step === 'generating-music') && (
        <section className="step-progress fade-in">
          {autoLyrics && (
            <div className="step-item step-lyrics">
              <div className={`step-icon ${step === 'generating-lyrics' ? 'active' : 'done'}`} />
              <div className="step-text">
                <span className="step-label">Lyrics generated</span>
                <span className="step-sublabel">auto-generated from your prompt</span>
              </div>
            </div>
          )}
          <div className="step-item step-music">
            <div className={`step-icon ${step === 'generating-music' ? 'active' : 'pending'}`} />
            <div className="step-text">
              <span className="step-label">Generating music</span>
              <span className="step-sublabel">this takes about 30–60 seconds</span>
            </div>
          </div>
          <div className="step-item">
            <div className="step-icon pending" />
            <div className="step-text">
              <span className="step-label" style={{ opacity: 0.4 }}>Ready to play</span>
            </div>
          </div>
        </section>
      )}
```

- [ ] **Step 4: Append step progress CSS to `src/index.css`**

```css
/* Step progress */
.step-progress {
  background: var(--color-surface);
  border-radius: 8px;
  padding: 1.25rem 1.5rem;
  border: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.step-item {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
}

.step-icon {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 2px;
}

.step-icon.done {
  background: var(--color-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: white;
  font-weight: 700;
}

.step-icon.done::after {
  content: '✓';
}

.step-icon.active {
  border: 2px solid var(--color-accent);
  border-top-color: transparent;
  animation: spin 0.8s linear infinite;
}

.step-icon.pending {
  border: 2px solid var(--color-border);
}

.step-text {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.step-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text);
}

.step-sublabel {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
}
```

- [ ] **Step 5: Run tests — 5 should pass, step progress tests still fail (flow not wired yet)**

```bash
npm test -- --reporter=line
```

Expected: `5 passed, 3 failed`

- [ ] **Step 6: Commit**

```bash
git add src/App.jsx src/index.css
git commit -m "feat: add step progress UI and replace generating boolean with step state"
```

---

### Task 7: Wire API module into App.jsx + auto-lyrics flow

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: Add import at top of `App.jsx`**

After `import './App.css'`, add:

```js
import { generateLyrics, generateMusic as apiGenerateMusic } from './api/minimax.js'
```

- [ ] **Step 2: Replace the entire `generateMusic` callback**

Find the `const generateMusic = useCallback(async () => {` block (currently lines 88–147) and replace it entirely with:

```js
const generateMusic = useCallback(async () => {
  if (!prompt.trim()) return
  if (!API_TOKEN) {
    setError('API token not configured. Add VITE_MINIMAX_API_TOKEN to your .env file.')
    return
  }

  setError(null)
  setAudioUrl(null)
  setProgress(0)
  setCurrentTime(0)

  const finalLyricsInput = lyrics.trim()
  const needsAutoLyrics = !finalLyricsInput
  setAutoLyrics(needsAutoLyrics)

  try {
    let finalLyrics = finalLyricsInput

    if (needsAutoLyrics) {
      setStep('generating-lyrics')
      finalLyrics = await generateLyrics(prompt, API_TOKEN)
    }

    setStep('generating-music')
    const url = await apiGenerateMusic(prompt, finalLyrics, API_TOKEN)

    setAudioUrl(url)
    audioRef.current.src = url
    setStep('idle')
  } catch (err) {
    setError(err.message)
    setStep('idle')
  }
}, [prompt, lyrics])
```

- [ ] **Step 3: Run all tests — all 8 must pass**

```bash
npm test -- --reporter=line
```

Expected: `8 passed`

- [ ] **Step 4: Commit**

```bash
git add src/App.jsx
git commit -m "feat: wire auto-lyrics generation into music generation flow"
```

---

### Task 8: Final smoke test in headed browser

- [ ] **Step 1: Run the check script in headed mode**

```bash
node check-generate.mjs
```

In the browser window, verify:
1. The prompt card shows the "Add lyrics" toggle
2. Without providing lyrics — step progress shows "Lyrics generated ✓" then "Generating music..." spinner, then player appears
3. Re-run with toggle on and lyrics typed — only "Generating music..." step appears, no lyrics step

- [ ] **Step 2: Final commit**

```bash
git add -A
git commit -m "feat: complete lyrics generation feature for SoundForge"
```
