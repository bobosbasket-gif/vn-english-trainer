// app.js
// Core app logic. No build step, no frameworks — plain DOM manipulation.

const state = {
  words: [],
  order: [],
  index: 0,
  score: 0,
  mistakes: [], // { en, vi, heard }
  flipped: false,
  isRecording: false
};

// ---------- Screen navigation ----------
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ---------- Data loading ----------
async function loadWords() {
  const res = await fetch('words.json');
  const words = await res.json();
  document.getElementById('deck-count').textContent = words.length;
  return words;
}

function shuffledIndices(n) {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- Session lifecycle ----------
function startSession() {
  state.order = shuffledIndices(state.words.length);
  state.index = 0;
  state.score = 0;
  state.mistakes = [];
  showScreen('screen-practice');
  renderCard();
}

function endSession() {
  const total = state.words.length;
  const accuracy = total > 0 ? Math.round((state.score / total) * 100) : 0;
  document.getElementById('final-score').textContent = `${state.score}/${total}`;
  document.getElementById('final-accuracy').textContent = `${accuracy}%`;

  const list = document.getElementById('mistakes-list');
  list.innerHTML = '';
  if (state.mistakes.length === 0) {
    list.innerHTML = '<li class="empty">Perfect run — no mistakes!</li>';
  } else {
    state.mistakes.forEach(m => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${m.en} <span style="color:#8888a0">(${m.vi})</span></span><span style="color:#f8a5a5">heard: "${m.heard || '—'}"</span>`;
      list.appendChild(li);
    });
  }
  showScreen('screen-results');
}

// ---------- Card rendering ----------
function currentWord() {
  return state.words[state.order[state.index]];
}

function renderCard() {
  const w = currentWord();
  document.getElementById('word-vi').textContent = w.vi;
  document.getElementById('word-en').textContent = w.en;
  document.getElementById('word-ipa').textContent = w.ipa;
  document.getElementById('word-example').textContent = w.example;

  document.getElementById('progress-label').textContent = `${state.index + 1} / ${state.words.length}`;
  document.getElementById('score-label').textContent = `Score: ${state.score}`;

  state.flipped = false;
  document.getElementById('flashcard-inner').classList.remove('flipped');
  setFeedback('', '');
}

function flipCard() {
  state.flipped = !state.flipped;
  document.getElementById('flashcard-inner').classList.toggle('flipped', state.flipped);
}

function nextCard() {
  if (state.index + 1 >= state.words.length) {
    endSession();
  } else {
    state.index += 1;
    renderCard();
  }
}

// ---------- Feedback UI ----------
function setFeedback(text, type) {
  const el = document.getElementById('feedback');
  el.textContent = text;
  el.className = 'feedback' + (type ? ' ' + type : '');
}

// ---------- Text-to-speech ----------
function speakWord(text) {
  if (!('speechSynthesis' in window)) {
    setFeedback('Text-to-speech is not supported in this browser.', 'incorrect');
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = 0.9;
  window.speechSynthesis.cancel(); // stop any previous utterance
  window.speechSynthesis.speak(utter);
}

// ---------- Normalization + scoring ----------
function normalize(str) {
  return (str || '')
    .toLowerCase()
    .trim()
    .replace(/[.,!?;:'"]/g, '')
    .replace(/\s+/g, ' ');
}

function isMatch(target, heard) {
  const t = normalize(target);
  const h = normalize(heard);
  if (!h) return false;
  return h === t || h.includes(t) || t.includes(h);
}

// ---------- Recording + transcription ----------
const RECORD_MS = 3000;
let mediaRecorder = null;
let audioChunks = [];

async function recordAndScore() {
  if (state.isRecording) return;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setFeedback('Microphone access is not supported in this browser.', 'incorrect');
    return;
  }

  const recordBtn = document.getElementById('btn-record');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    state.isRecording = true;

    recordBtn.classList.add('recording');
    recordBtn.textContent = '🎤 Listening...';
    setFeedback('Listening... say the English word now.', 'listening');

    mediaRecorder.ondataavailable = e => audioChunks.push(e.data);

    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      recordBtn.classList.remove('recording');
      recordBtn.textContent = '🎤 Practice';
      state.isRecording = false;

      const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
      await scorePronunciation(audioBlob);
    };

    mediaRecorder.start();
    setTimeout(() => {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    }, RECORD_MS);
  } catch (err) {
    console.error('Mic error:', err);
    state.isRecording = false;
    recordBtn.classList.remove('recording');
    recordBtn.textContent = '🎤 Practice';
    setFeedback('Could not access microphone. Check browser permissions.', 'incorrect');
  }
}

async function scorePronunciation(audioBlob) {
  const w = currentWord();
  setFeedback('Checking pronunciation...', 'listening');

  try {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');

    const res = await fetch('/api/transcribe', { method: 'POST', body: formData });
    const data = await res.json();

    if (!res.ok) {
      setFeedback(data.error || 'Transcription failed.', 'incorrect');
      return;
    }

    const heard = data.transcript || '';
    const correct = isMatch(w.en, heard);

    if (correct) {
      state.score += 1;
      document.getElementById('score-label').textContent = `Score: ${state.score}`;
      setFeedback(`✅ Correct! Heard: "${heard}"`, 'correct');
      setTimeout(nextCard, 1200);
    } else {
      state.mistakes.push({ en: w.en, vi: w.vi, heard });
      setFeedback(`❌ Heard: "${heard || '(nothing recognized)'}" — target: "${w.en}"`, 'incorrect');
    }
  } catch (err) {
    console.error('Transcription request failed:', err);
    setFeedback('Network error while checking pronunciation.', 'incorrect');
  }
}

// ---------- Wire up events ----------
document.getElementById('btn-start').addEventListener('click', startSession);
document.getElementById('flashcard').addEventListener('click', flipCard);
document.getElementById('btn-listen').addEventListener('click', () => speakWord(currentWord().en));
document.getElementById('btn-record').addEventListener('click', recordAndScore);
document.getElementById('btn-skip').addEventListener('click', nextCard);
document.getElementById('btn-restart').addEventListener('click', startSession);

// ---------- Init ----------
(async function init() {
  state.words = await loadWords();
})();
