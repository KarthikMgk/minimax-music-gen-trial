# Minimax Music Generator

A simple React web app for generating music using the Minimax Music 2.6 API.

## Setup

1. Copy `.env.example` to `.env` (already done if you cloned this repo)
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

## Tech Stack

- React 18 + Vite
- Plain CSS (no framework)
- HTML5 Audio API