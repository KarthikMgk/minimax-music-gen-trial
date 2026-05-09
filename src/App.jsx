import { useState, useRef, useEffect, useCallback } from 'react'
import './App.css'

const API_TOKEN = import.meta.env.VITE_MINIMAX_API_TOKEN

const POLL_INTERVAL = 3000
const MAX_POLL_ATTEMPTS = 60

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
                {formatTime(currentTime)} / {formatTime(duration)}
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