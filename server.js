// server.js
// Minimal Express backend. Serves the static frontend and proxies audio
// to Groq's Whisper API for transcription, keeping GROQ_API_KEY server-side only.
// Per AGENTS.md: .env is read ONLY to load GROQ_API_KEY at startup. Never log its value.

require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

if (!GROQ_API_KEY) {
  console.warn('[WARN] GROQ_API_KEY is not set. Create a .env file (see .env.example). /api/transcribe will fail until this is set.');
}

// POST /api/transcribe
// Accepts multipart/form-data with field "audio" (recorded audio blob).
// Forwards it to Groq Whisper and returns the transcript text.
app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }
    if (!GROQ_API_KEY) {
      return res.status(500).json({ error: 'Server is missing GROQ_API_KEY. Check your .env file.' });
    }

    const groqForm = new FormData();
    const audioBlob = new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/webm' });
    groqForm.append('file', audioBlob, 'recording.webm');
    groqForm.append('model', 'whisper-large-v3-turbo');
    groqForm.append('language', 'en');
    groqForm.append('response_format', 'json');

    const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${GROQ_API_KEY}` },
      body: groqForm
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      console.error('Groq transcription error:', groqRes.status, errText);
      return res.status(502).json({ error: 'Transcription service error' });
    }

    const data = await groqRes.json();
    return res.json({ transcript: (data.text || '').trim() });
  } catch (err) {
    console.error('Unexpected error in /api/transcribe:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/feedback  (stretch goal)
// Body: { targetWord: string, transcript: string }
// Uses a fast Groq LLM to give a short, encouraging explanation of the
// pronunciation gap. Only called from the frontend when a word is marked incorrect.
app.post('/api/feedback', async (req, res) => {
  try {
    const { targetWord, transcript } = req.body || {};
    if (!targetWord) {
      return res.status(400).json({ error: 'targetWord is required' });
    }
    if (!GROQ_API_KEY) {
      return res.status(500).json({ error: 'Server is missing GROQ_API_KEY. Check your .env file.' });
    }

    const prompt = `A Vietnamese learner of English tried to say the word "${targetWord}". ` +
      `Speech-to-text heard: "${transcript || '(nothing recognized)'}". ` +
      `In ONE short encouraging sentence (max 25 words), explain the likely pronunciation issue ` +
      `and one concrete tip to fix it. No preamble, just the sentence.`;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 80,
        temperature: 0.4
      })
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      console.error('Groq feedback error:', groqRes.status, errText);
      return res.status(502).json({ error: 'Feedback service error' });
    }

    const data = await groqRes.json();
    const feedback = data.choices?.[0]?.message?.content?.trim() || '';
    return res.json({ feedback });
  } catch (err) {
    console.error('Unexpected error in /api/feedback:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`VN English Trainer running at http://localhost:${PORT}`);
});
