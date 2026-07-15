# CURRENT_PROG.md

## Features implemented

1. **Project skeleton** — 3 screens (Home, Practice, Results) with navigation. Done.
2. **Word deck** — `public/words.json`, 20 words themed around common Vietnamese
   mispronunciation patterns (final consonants, "th" sounds, consonant clusters). Done.
3. **Backend skeleton** — Express server, serves frontend statically, `/api/transcribe`
   endpoint wired to Groq Whisper (`whisper-large-v3-turbo`). Done.
4. **Flashcard flip + TTS Listen button** — browser-native `speechSynthesis`, no API key
   needed. Done.
5. **Audio recording + scoring** — `MediaRecorder` captures 3s of audio, sends to
   `/api/transcribe`, normalizes and compares transcript to target word, updates score
   and mistake list. Done.
6. **Results screen** — final score, accuracy %, list of mispronounced words with what
   was heard vs. target. Done.
7. **Polish** — dark theme, flip animation, pulsing record indicator. Done (first pass).
8. **`/api/feedback` stretch endpoint** — backend route built (Groq LLM explains the
   likely pronunciation issue), **not yet called from the frontend UI**.

## Files changed / created

- `package.json`, `server.js`, `.env.example`, `.gitignore`
- `public/index.html`, `public/style.css`, `public/app.js`, `public/words.json`
- `README.md`

## Outstanding issues / not done

- **No automated tests, lint, or build step have been run.** This is a plain
  Node/Express + vanilla JS project with no bundler, so "build" is effectively a no-op,
  but no lint config (e.g. ESLint) or test suite (e.g. Jest) has been set up yet —
  flagging honestly per `AGENTS.md` rather than claiming this step was done.
- `/api/feedback` is implemented server-side but has no UI hook — currently a mistake
  only shows "heard X, target Y", not the LLM explanation.
- Matching logic (`isMatch` in `app.js`) uses simple normalization + substring match,
  not fuzzy/phonetic matching — may be too strict or too lenient for some words;
  untested against real Vietnamese-accented speech.
- No `localStorage` persistence — refreshing mid-session loses progress (by design,
  see Non-Goals in `CLAUDE.md`, but worth confirming that's still acceptable).
- Deck is fixed at 20 words; no deck selector UI even though `words.json` could support
  multiple decks.

## Suggested next steps

1. Run the app locally with a real `GROQ_API_KEY` and test the full loop end-to-end
   (mic permission, recording, transcription accuracy) before the demo.
2. If time allows: wire `/api/feedback` into the "incorrect" feedback state in `app.js`.
3. Add a couple of basic tests: `isMatch()` normalization cases, and a smoke test that
   `/api/transcribe` returns 400 with no file attached.
4. Consider a push-to-talk (mousedown/mouseup) recording UX instead of fixed 3s window,
   if 3 seconds proves too short/long in testing.

## Waiting for approval before continuing per AGENTS.md workflow.
