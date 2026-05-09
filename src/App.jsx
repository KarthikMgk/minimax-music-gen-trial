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
      const display = document.getElementById('time-display')
      if (display && audioRef.current.duration) {
        const current = formatTime(audioRef.current.currentTime)
        const total = formatTime(audioRef.current.duration)
        display.textContent = `${current} / ${total}`
        setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100)
      }
    })
    audioRef.current.addEventListener('loadedmetadata', () => {
      setDuration(audioRef.current.duration)
    })
    audioRef.current.addEventListener('ended', () => {
      setPlaying(false)
      setProgress(0)
      const display = document.getElementById('time-display')
      if (display) display.textContent = '0:00 / 0:00'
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
          audioRef.current.src = data.audio_url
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
              <span className="time-display" id="time-display">
                0:00 / {formatTime(duration)}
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