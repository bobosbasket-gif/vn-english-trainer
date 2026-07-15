# VN English Trainer

Flashcard app to help Vietnamese speakers learn English vocabulary and practice
pronunciation, with speech-to-text scoring powered by Groq's Whisper API.

Built for VAIC Hackathon — July 2026 — Education Track.

## Requirements

- Node.js 18 or newer (uses built-in `fetch`, `FormData`, `Blob`)
- A Groq API key — https://console.groq.com
- Chrome or Edge recommended (for microphone recording support)

## Setup

1. Copy this whole folder to your laptop.
2. Install dependencies:
   ```
   npm install
   ```
3. Create your `.env` file from the example:
   ```
   cp .env.example .env
   ```
   Then open `.env` and paste in your real Groq API key:
   ```
   GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxx
   PORT=3000
   ```
4. Start the server:
   ```
   npm start
   ```
5. Open your browser at:
   ```
   http://localhost:3000
   ```

## How it works

- **Home screen** — shows deck size, Start Practice button.
- **Practice screen** — flip the card to reveal the English word, tap "Listen"
  to hear it spoken (browser text-to-speech, no API call), tap "Practice" to
  record yourself saying it. Recording auto-stops after 3 seconds and is sent
  to the backend, which forwards it to Groq Whisper for transcription and
  scores it against the target word.
- **Results screen** — final score, accuracy, and a list of words to review.

## Project structure

```
vn-english-trainer/
├── server.js           Express server + /api/transcribe + /api/feedback
├── package.json
├── .env.example         Template — copy to .env and fill in your key
├── .gitignore
└── public/
    ├── index.html        3 screens: home, practice, results
    ├── style.css          Dark theme, flip-card animation
    ├── app.js             All frontend logic (state, TTS, recording, scoring)
    └── words.json         20-word deck (Vietnamese, English, IPA, example)
```

## Notes

- The Groq API key never reaches the browser — it's only used server-side in
  `server.js`.
- The `/api/feedback` endpoint (short LLM explanation of pronunciation
  mistakes) is built but not yet wired into the UI — see `CURRENT_PROG.md`
  for suggested next steps.
- No backend database — everything resets when you refresh the page. This is
  intentional for the hackathon MVP scope (see `CLAUDE.md`).
