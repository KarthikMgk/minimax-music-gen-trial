# Minimax Music Generator - Design Spec

## Overview

A simple React web app that allows users to generate music from text prompts using the Minimax Music 2.6 API.

## Tech Stack

- React 18 + Vite (lightweight, fast development)
- Plain CSS (no framework - simple UI doesn't need it)
- HTML5 Audio API for playback

## Core Flow

1. User enters text prompt in textarea
2. User clicks "Generate" button
3. App sends POST request to Minimax Music 2.6 API
4. App polls for completion every 3 seconds
5. On success, audio URL is loaded into player
6. User can play/pause and download the generated music

## Components

```
App
├── Header (title, minimal branding)
├── PromptInput (textarea + generate button)
├── GenerationStatus (loading state, progress indicator)
└── AudioPlayer (play/pause, progress bar, download link)
```

### Header
- App title: "Minimax Music Generator"
- Minimal styling, clean look

### PromptInput
- Textarea for entering music description/prompt
- Placeholder text with example prompt
- Generate button (disabled while generating)
- Optional: character count

### GenerationStatus
- Shows "Generating..." while waiting
- Spinner or progress indicator
- Estimated time if available

### AudioPlayer
- Play/Pause button
- Progress bar (scrubable)
- Duration display
- Download button

## API Integration

### Generate Music
```
POST https://api.minimax.io/v1/music_generation
Headers:
  Authorization: Bearer <token>
  Content-Type: application/json

Body:
{
  "model": "music-2.6",
  "prompt": "<user prompt>",
  "audio_setting": {
    "sample_rate": 44100,
    "bitrate": 256000,
    "format": "mp3"
  }
}
```

### Poll for Status
```
GET https://api.minimax.io/v1/music_generation/{task_id}
Headers:
  Authorization: Bearer <token>

Response:
{
  "status": "completed" | "processing" | "failed",
  "audio_url": "<url when completed>"
}
```

Poll every 3 seconds until status is "completed" or "failed".

## Error Handling

- Display user-friendly error messages on API failure
- Retry button to re-attempt generation
- Handle network timeouts gracefully
- Show clear loading states

## Environment Variables

- `VITE_MINIMAX_API_TOKEN` - API token for authentication

## File Structure

```
src/
├── App.jsx
├── App.css
├── main.jsx
└── index.css
.env.example
```

## Design Principles

- Clean, minimal UI - nothing fancy
- Focus on functionality
- Responsive design (works on desktop and mobile)
- Accessible (proper labels, keyboard navigation)