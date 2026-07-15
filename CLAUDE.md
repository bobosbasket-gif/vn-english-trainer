# CLAUDE.md

Project context and working agreements for this repo. Read this before starting any work.

## Project

**Name:** (TBD) Vietnamese English Flashcard & Pronunciation Trainer
**Event:** VAIC Hackathon — July 2026 — Education Track
**Constraint:** ~2 hour build window
**Goal:** Help Vietnamese learners build English vocabulary and practice pronunciation via flashcards, using Groq's Whisper API for accurate speech-to-text scoring.

## Core Concept

A flashcard app where:
1. User sees a Vietnamese word/phrase
2. Flips card → reveals English word, IPA pronunciation, example sentence
3. "Listen" button → browser speaks the word (TTS, native)
4. "Practice" button → user records themselves speaking the word; audio is sent to backend, which forwards it to Groq Whisper for transcription; result is scored against the target word
5. Score/streak tracked through a practice session, summarized at the end
6. *(Stretch)* Groq LLM gives a short explanation of what was mispronounced, not just right/wrong

## Architecture Decision

**Minimal backend required** — changed from the original no-backend plan because the Groq API key must not be exposed in frontend code.

| Layer | Choice |
|---|---|
| Frontend | Vanilla JS (or lightweight framework if team is comfortable) |
| Text-to-Speech | Web Speech API — `SpeechSynthesisUtterance` (browser-native, no key, unchanged) |
| Audio capture | `MediaRecorder` API in browser, sends recorded blob to backend |
| Speech-to-Text | **Groq Whisper API** (e.g. `whisper-large-v3-turbo`), called server-side only |
| Backend | Minimal Express (Node) or Flask (Python) server — pick whichever the team is faster in |
| Word data | Local JSON, bundled with app (20–50 words) |
| Persistence | None for MVP, or `localStorage` if time allows |
| Feedback (stretch) | Groq LLM (e.g. `llama-3.1-8b-instant`) — short pronunciation feedback string |

### API Endpoints

| Endpoint | Method | Purpose | Priority |
|---|---|---|---|
| `/api/transcribe` | POST | Receives audio blob, forwards to Groq Whisper, returns transcript text | Core — build this |
| `/api/feedback` | POST | Receives target word + transcript, forwards to Groq LLM, returns short feedback string | Stretch — only if time remains |

### Secrets

- `GROQ_API_KEY` lives in `.env`, loaded **server-side only** at backend startup.
- Never sent to or accessible from the frontend/browser.
- `.env` reading is permitted per the updated `AGENTS.md` rule, strictly for loading this key into backend code — see that file for the exact constraint.

**Known constraint:** Recording audio in-browser requires mic permission (same as before), but transcription itself no longer depends on Chrome-only `SpeechRecognition` — Groq Whisper is more accurate for Vietnamese-accented English and isn't browser-locked. TTS playback still assumes a modern browser with `speechSynthesis` support.

## Screens (3 total)

1. **Home** — title, instructions, Start button (+ optional deck selector)
2. **Practice** — flashcard flip, Listen button, Practice (record) button, correct/incorrect feedback, progress + running score, Next/Skip
3. **Results** — final score, accuracy %, list of mispronounced words, Practice Again button

No login, no settings screen, no user profiles.

## Build Order (2-hour budget)

1. Project skeleton — 3 screens, navigation, no logic (~15 min)
2. Word deck (JSON, 20–30 words: VN, EN, IPA, example sentence) (~10 min)
3. Backend skeleton — server + `/api/transcribe` endpoint wired to Groq Whisper (~25 min) — **can run in parallel with step 4/5 (frontend) via multi-agent split**
4. Flashcard flip + TTS Listen button (~20 min)
5. Audio recording (`MediaRecorder`) + call to `/api/transcribe` + match/score logic (~30 min)
6. Score tracking + Results screen (~15 min)
7. Polish: styling, transitions, mobile-friendliness (~10 min)
8. *(Only if time remains)* `/api/feedback` endpoint + UI to show it

Suggested parallel split: **Agent/person A** builds backend (steps 3, 8), **Agent/person B** builds frontend (steps 1, 2, 4, 5, 6, 7), meeting at the `/api/transcribe` request/response contract.

## Working Agreements (per AGENTS.md)

This project follows `AGENTS.md` in the repo root. Key points reproduced here for visibility:

- Work on **one feature at a time**.
- Per feature: implement → run tests → run lint → build → review changed files → explain what changed → **wait for approval** before continuing.
- Prefer modifying existing files over large refactors.
- Keep functions under 50 lines when possible.
- Add tests for new functionality (kept lightweight given the time budget — sanity checks on scoring/matching logic and the transcribe endpoint contract, rather than full coverage, unless told otherwise).
- `.env` may be read **only** to load `GROQ_API_KEY` into backend startup code. Never log, print, or commit its contents.
- Track feature list and progress in `CURRENT_PROG.md`, updated at the end of each completed feature.

## Open Decisions

- [ ] Final word list theme (e.g. "50 most commonly mispronounced words by Vietnamese speakers" vs. general vocab)
- [ ] Backend framework: Express (Node) vs Flask (Python) — pick based on team's fastest language
- [ ] Whether to pursue the `/api/feedback` stretch goal
- [ ] Team split for parallel backend/frontend work

## Non-Goals (for hackathon MVP)

- User accounts / auth
- Persistent backend / database
- Spaced repetition algorithm
- Large word database (keep to a curated 20–50 words)
