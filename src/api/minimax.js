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
