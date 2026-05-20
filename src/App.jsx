import { useState, useRef, useEffect, useCallback } from 'react'
import './App.css'

const API_TOKEN = import.meta.env.VITE_MINIMAX_API_TOKEN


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
  const [step, setStep] = useState('idle') // 'idle' | 'generating-lyrics' | 'generating-music'
  const [autoLyrics, setAutoLyrics] = useState(false)
  const [audioUrl, setAudioUrl] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState(null)
  const [lyrics, setLyrics] = useState('')
  const [showLyrics, setShowLyrics] = useState(false)
  const audioRef = useRef(null)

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

    }
  }, [])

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
          lyrics: 'la la la la la la la la',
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

      if (data.base_resp?.status_code !== 0) {
        throw new Error(data.base_resp?.status_msg || 'API error')
      }

      if (!data.data?.audio) {
        throw new Error('Invalid response: missing audio data')
      }

      // API returns hex-encoded MP3 — convert to a blob URL for playback
      const hex = data.data.audio
      const bytes = new Uint8Array(hex.match(/.{1,2}/g).map(b => parseInt(b, 16)))
      const blob = new Blob([bytes], { type: 'audio/mp3' })
      const url = URL.createObjectURL(blob)

      setAudioUrl(url)
      audioRef.current.src = url
    } catch (err) {
      setError(err.message)
    }
  }, [prompt])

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
          disabled={step !== 'idle'}
        />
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
            disabled={step !== 'idle'}
          />
        )}

        <div className="prompt-actions">
          <button
            className="generate-btn"
            onClick={generateMusic}
            disabled={step !== 'idle' || !prompt.trim()}
          >
            {step !== 'idle' ? 'Generating...' : 'Generate'}
          </button>
        </div>
      </section>

      {error && (
        <section className="status-section error fade-in">
          <p>{error}</p>
        </section>
      )}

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