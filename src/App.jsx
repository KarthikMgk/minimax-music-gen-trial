import { useState, useRef, useEffect, useCallback } from 'react'
import './App.css'

const API_TOKEN = import.meta.env.VITE_MINIMAX_API_TOKEN

const POLL_INTERVAL = 3000
const MAX_POLL_ATTEMPTS = 60

const WaveIcon = () => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M8 28C8 28 12 20 16 20C20 20 20 36 24 36C28 36 28 16 32 16C36 16 40 28 40 28"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
)

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5v14l11-7z" />
  </svg>
)

const PauseIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
  </svg>
)

const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
)

function App() {
  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState(null)
  const audioRef = useRef(null)
  const pollAbortRef = useRef(null)

  useEffect(() => {
    audioRef.current = new Audio()

    const handleTimeUpdate = () => {
      if (audioRef.current && audioRef.current.duration) {
        setCurrentTime(audioRef.current.currentTime)
        setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100)
      }
    }

    const handleLoadedMetadata = () => {
      if (audioRef.current) {
        setDuration(audioRef.current.duration)
      }
    }

    const handleEnded = () => {
      setPlaying(false)
      setProgress(0)
      setCurrentTime(0)
    }

    audioRef.current.addEventListener('timeupdate', handleTimeUpdate)
    audioRef.current.addEventListener('loadedmetadata', handleLoadedMetadata)
    audioRef.current.addEventListener('ended', handleEnded)

    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.removeEventListener('timeupdate', handleTimeUpdate)
        audioRef.current.removeEventListener('loadedmetadata', handleLoadedMetadata)
        audioRef.current.removeEventListener('ended', handleEnded)
      }
      if (pollAbortRef.current) {
        pollAbortRef.current = false
      }
    }
  }, [])

  const generateMusic = useCallback(async () => {
    if (!prompt.trim()) return
    if (!API_TOKEN) {
      setError('API token not configured. Add VITE_MINIMAX_API_TOKEN to your .env file.')
      return
    }

    setGenerating(true)
    setError(null)
    setAudioUrl(null)
    setProgress(0)
    setCurrentTime(0)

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

      if (!data.task_id) {
        throw new Error('Invalid response: missing task_id')
      }

      pollForCompletion(data.task_id)
    } catch (err) {
      setError(err.message)
      setGenerating(false)
    }
  }, [prompt])

  const pollForCompletion = useCallback(async (taskId) => {
    let attempts = 0
    pollAbortRef.current = true

    const poll = async () => {
      if (!pollAbortRef.current) return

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
          if (!data.audio_url) {
            throw new Error('Invalid response: missing audio_url')
          }
          setAudioUrl(data.audio_url)
          audioRef.current.src = data.audio_url
          setGenerating(false)
        } else if (data.status === 'failed') {
          throw new Error('Music generation failed')
        } else {
          attempts++
          if (attempts < MAX_POLL_ATTEMPTS && pollAbortRef.current) {
            setTimeout(poll, POLL_INTERVAL)
          } else if (attempts >= MAX_POLL_ATTEMPTS) {
            throw new Error('Generation timed out')
          }
        }
      } catch (err) {
        if (pollAbortRef.current) {
          setError(err.message)
          setGenerating(false)
        }
      }
    }

    poll()
  }, [])

  const togglePlay = useCallback(() => {
    if (!audioRef.current || !audioUrl) return

    if (playing) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setPlaying(!playing)
  }, [playing, audioUrl])

  const handleProgressClick = useCallback((e) => {
    if (!audioRef.current || !duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const percent = (e.clientX - rect.left) / rect.width
    audioRef.current.currentTime = percent * duration
  }, [duration])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="app">
      <header className="header">
        <div className="logo-mark">
          <WaveIcon />
        </div>
        <h1>SoundForge</h1>
        <p>Professional music generation</p>
      </header>

      <section className="prompt-section">
        <label className="prompt-label" htmlFor="music-prompt">Describe your track</label>
        <textarea
          id="music-prompt"
          className="prompt-textarea"
          placeholder="Indie folk, melancholic, introspective with acoustic guitar..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={generating}
        />
        <div className="prompt-actions">
          <button
            className="generate-btn"
            onClick={generateMusic}
            disabled={generating || !prompt.trim()}
          >
            {generating ? 'Generating...' : 'Generate'}
          </button>
        </div>
      </section>

      {error && (
        <section className="status-section error fade-in">
          <p>{error}</p>
        </section>
      )}

      {generating && !audioUrl && (
        <section className="status-section fade-in">
          <div className="spinner"></div>
          <p>Creating your track...</p>
        </section>
      )}

      {audioUrl && (
        <section className="player-section fade-in">
          <div className="player-header">
            <span className="player-badge">Track</span>
            <span className="player-title">Generated Track</span>
          </div>
          <div className="player-controls">
            <button className="play-btn" onClick={togglePlay}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <div className="progress-container">
              <div className="progress-bar" onClick={handleProgressClick}>
                <div className="progress-fill" style={{ width: `${progress}%` }}></div>
              </div>
              <span className="time-display">
                {formatTime(currentTime)} <span>/</span> {formatTime(duration)}
              </span>
            </div>
          </div>
          <div className="player-actions">
            <a href={audioUrl} download className="download-btn">
              <DownloadIcon />
              Download
            </a>
          </div>
        </section>
      )}
    </div>
  )
}

export default App