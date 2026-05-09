# Minimax Music Generator Implementation Plan

**Goal:** Build a simple React web app that generates music from text prompts using the Minimax Music 2.6 API.

**Architecture:** React 18 + Vite frontend calling Minimax API directly. Single page app with HTML5 Audio for playback.

**Tech Stack:** React 18, Vite, plain CSS, HTML5 Audio API

---

## Task 1: Scaffold Vite + React Project

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`
- Create: `.env.example`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "minimax-music-generator",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0"
  }
}
```

- [ ] **Step 2: Create vite.config.js**

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

- [ ] **Step 3: Create index.html**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Minimax Music Generator</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Create .env.example**

```
VITE_MINIMAX_API_TOKEN=your_api_token_here
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`

- [ ] **Step 6: Commit**

```bash
git add package.json vite.config.js index.html .env.example
git commit -m "feat: scaffold Vite + React project"
```

---

## Task 2: Create CSS Files

**Files:**
- Create: `src/index.css`
- Create: `src/App.css`

- [ ] **Step 1: Create src/index.css**

```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f5f5f5;
  color: #333;
  line-height: 1.6;
}

#root {
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem;
}
```

- [ ] **Step 2: Create src/App.css**

```css
.header {
  text-align: center;
  margin-bottom: 2rem;
}

.header h1 {
  font-size: 1.75rem;
  font-weight: 600;
  color: #222;
}

.prompt-section {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.prompt-textarea {
  width: 100%;
  min-height: 100px;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 1rem;
  font-family: inherit;
  resize: vertical;
  margin-bottom: 1rem;
}

.prompt-textarea:focus {
  outline: none;
  border-color: #666;
}

.generate-btn {
  background: #222;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.2s;
}

.generate-btn:hover:not(:disabled) {
  background: #444;
}

.generate-btn:disabled {
  background: #999;
  cursor: not-allowed;
}

.status-section {
  text-align: center;
  padding: 2rem;
  color: #666;
}

.spinner {
  display: inline-block;
  width: 24px;
  height: 24px;
  border: 3px solid #ddd;
  border-top-color: #222;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.player-section {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.player-controls {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.play-btn {
  background: #222;
  color: white;
  border: none;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
}

.play-btn:hover {
  background: #444;
}

.progress-container {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.progress-bar {
  flex: 1;
  height: 6px;
  background: #ddd;
  border-radius: 3px;
  cursor: pointer;
  position: relative;
}

.progress-fill {
  height: 100%;
  background: #222;
  border-radius: 3px;
  width: 0%;
  transition: width 0.1s;
}

.time-display {
  font-size: 0.875rem;
  color: #666;
  min-width: 80px;
}

.download-btn {
  background: transparent;
  border: 1px solid #ddd;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.875rem;
  color: #333;
  text-decoration: none;
  display: inline-block;
}

.download-btn:hover {
  background: #f5f5f5;
}
```

- [ ] **Step 3: Commit**

```bash
git add src/index.css src/App.css
git commit -m "feat: add CSS styles"
```

---

## Task 3: Create React Components

**Files:**
- Create: `src/main.jsx`
- Create: `src/App.jsx`

- [ ] **Step 1: Create src/main.jsx**

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 2: Create src/App.jsx`

```jsx
import { useState, useRef, useEffect } from 'react'
import './App.css'

const API_TOKEN = import.meta.env.VITE_MINIMAX_API_TOKEN

function App() {
  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState(null)
  const audioRef = useRef(null)

  useEffect(() => {
    audioRef.current = new Audio()
    audioRef.current.addEventListener('timeupdate', () => {
      if (audioRef.current.duration) {
        setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100)
      }
    })
    audioRef.current.addEventListener('loadedmetadata', () => {
      setDuration(audioRef.current.duration)
    })
    audioRef.current.addEventListener('ended', () => {
      setPlaying(false)
      setProgress(0)
    })
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
      }
    }
  }, [])

  const generateMusic = async () => {
    if (!prompt.trim()) return
    if (!API_TOKEN) {
      setError('API token not configured. Add VITE_MINIMAX_API_TOKEN to your .env file.')
      return
    }

    setGenerating(true)
    setError(null)
    setAudioUrl(null)

    try {
      const response = await fetch('https://api.minimax.io/v1/music_generation', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'music-2.6',
          prompt: prompt,
          audio_setting: {
            sample_rate: 44100,
            bitrate: 256000,
            format: 'mp3'
          }
        })
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()
      const taskId = data.task_id

      pollForCompletion(taskId)
    } catch (err) {
      setError(err.message)
      setGenerating(false)
    }
  }

  const pollForCompletion = async (taskId) => {
    const maxAttempts = 60
    let attempts = 0

    const poll = async () => {
      try {
        const response = await fetch(`https://api.minimax.io/v1/music_generation/${taskId}`, {
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`
          }
        })

        if (!response.ok) {
          throw new Error(`Poll error: ${response.status}`)
        }

        const data = await response.json()

        if (data.status === 'completed') {
          setAudioUrl(data.audio_url)
          setGenerating(false)
        } else if (data.status === 'failed') {
          throw new Error('Music generation failed')
        } else {
          attempts++
          if (attempts < maxAttempts) {
            setTimeout(poll, 3000)
          } else {
            throw new Error('Generation timed out')
          }
        }
      } catch (err) {
        setError(err.message)
        setGenerating(false)
      }
    }

    poll()
  }

  const togglePlay = () => {
    if (playing) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setPlaying(!playing)
  }

  const handleProgressClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const percent = (e.clientX - rect.left) / rect.width
    audioRef.current.currentTime = percent * audioRef.current.duration
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Minimax Music Generator</h1>
      </header>

      <section className="prompt-section">
        <textarea
          className="prompt-textarea"
          placeholder="Describe the music you want to generate... (e.g., 'Indie folk, melancholic, introspective')"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={generating}
        />
        <button
          className="generate-btn"
          onClick={generateMusic}
          disabled={generating || !prompt.trim()}
        >
          {generating ? 'Generating...' : 'Generate'}
        </button>
      </section>

      {error && (
        <section className="status-section" style={{ color: '#c00' }}>
          <p>Error: {error}</p>
        </section>
      )}

      {generating && !audioUrl && (
        <section className="status-section">
          <div className="spinner"></div>
          <p>Generating your music... this may take a minute.</p>
        </section>
      )}

      {audioUrl && (
        <section className="player-section">
          <div className="player-controls">
            <button className="play-btn" onClick={togglePlay}>
              {playing ? '❚❚' : '▶'}
            </button>
            <div className="progress-container">
              <div className="progress-bar" onClick={handleProgressClick}>
                <div className="progress-fill" style={{ width: `${progress}%` }}></div>
              </div>
              <span className="time-display">
                {formatTime(audioRef.current?.currentTime || 0)} / {formatTime(duration)}
              </span>
            </div>
          </div>
          <a href={audioUrl} download className="download-btn">
            Download
          </a>
        </section>
      )}
    </div>
  )
}

export default App
```

- [ ] **Step 3: Fix time display bug in App.jsx**

The time display won't update properly because it reads from audioRef.current which isn't reactive. Replace the time display span with:

```jsx
<span className="time-display">
  {formatTime(audioRef.current?.currentTime || 0)} / {formatTime(duration)}
</span>
```

To:

```jsx
<span className="time-display" id="time-display">
  0:00 / {formatTime(duration)}
</span>
```

And update the timeupdate listener to:

```jsx
audioRef.current.addEventListener('timeupdate', () => {
  const display = document.getElementById('time-display')
  if (display && audioRef.current.duration) {
    const current = formatTime(audioRef.current.currentTime)
    const total = formatTime(audioRef.current.duration)
    display.textContent = `${current} / ${total}`
    setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100)
  }
})
```

Run: `npm run dev` to verify the app works.

- [ ] **Step 4: Commit**

```bash
git add src/main.jsx src/App.jsx
git commit -m "feat: create React app with music generation"
```

---

## Task 4: Add .env File and README

**Files:**
- Create: `.env`
- Create: `README.md`

- [ ] **Step 1: Create .env from .env.example**

Run: `cp .env.example .env`

- [ ] **Step 2: Update .env with placeholder**

Edit .env to:

```
VITE_MINIMAX_API_TOKEN=YOUR_TOKEN_HERE
```

- [ ] **Step 3: Create README.md**

```markdown
# Minimax Music Generator

A simple React web app for generating music using the Minimax Music 2.6 API.

## Setup

1. Copy `.env.example` to `.env`
2. Add your Minimax API token to `.env`:
   ```
   VITE_MINIMAX_API_TOKEN=your_token_here
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run the dev server:
   ```bash
   npm run dev
   ```
5. Open http://localhost:5173 in your browser

## Usage

1. Enter a text prompt describing the music you want to generate
2. Click "Generate" and wait for the music to be created
3. Use the player to listen or download the generated music
```

- [ ] **Step 4: Commit**

```bash
git add .env README.md
git commit -m "docs: add README and .env file"
```

---

## Task 5: Verify and Test

- [ ] **Step 1: Verify app builds**

Run: `npm run build`
Expected: Build completes without errors

- [ ] **Step 2: Verify dev server starts**

Run: `npm run dev`
Expected: Server starts on http://localhost:5173

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat: complete Minimax Music Generator"
```