// Meme Typing Race - Game Logic

// ===== MEME CORPUS =====
const MEMES = [
  "All your base are belong to us",
  "I'm in danger",
  "This is fine",
  "Do a barrel roll",
  "It's over 9000",
  "One does not simply walk into Mordor",
  "I am the Senate",
  "They're the same picture",
  "I'm something of a scientist myself",
  "I'll be back",
  "Hasta la vista, baby",
  "You shall not pass",
  "I find your lack of faith disturbing",
  "No, I am your father",
  "Why so serious",
  "You're a wizard, Harry",
  "I'm not locked in here with you, you're locked in here with me",
  "I have altered the deal, pray I don't alter it any further",
  "I am the one who knocks",
  "Say my name",
  "I am the danger",
  "I'm the guy who knocks",
  "I am the one who knocks",
  "E",
  "It's free real estate",
  "We are number one",
  "Do you know the way",
  "I'm in danger",
  "This is fine",
  "All your base are belong to us",
  "Do a barrel roll",
  "It's over 9000",
  "One does not simply walk into Mordor",
  "I am the Senate",
  "They're the same picture",
  "I'm something of a scientist myself",
  "I'll be back",
  "Hasta la vista, baby",
  "You shall not pass",
  "I find your lack of faith disturbing",
  "No, I am your father",
  "Why so serious",
  "You're a wizard, Harry",
  "I'm not locked in here with you, you're locked in here with me",
  "I have altered the deal, pray I don't alter it any further",
  "I am the one who knocks",
  "Say my name",
  "I am the danger",
  "I'm the guy who knocks",
  "I am the one who knocks",
  "E"
];

// ===== GAME STATE =====
let state = {
  phase: 'idle',        // idle | playing | finished
  originalText: '',
  maskedText: '',
  typedIndex: 0,
  correctChars: 0,
  totalKeystrokes: 0,
  startTime: null,
  elapsed: 0,
  timerInterval: null,
  timeLeft: 30,
  wpm: 0,
  accuracy: 100
};

// ===== DOM REFERENCES =====
const memeTextEl = document.getElementById('meme-text');
const hiddenInput = document.getElementById('hidden-input');
const startBtn = document.getElementById('start-btn');
const timerEl = document.getElementById('timer');
const wpmEl = document.getElementById('wpm');
const accuracyEl = document.getElementById('accuracy');
const overlay = document.getElementById('game-over-overlay');
const finalWpm = document.getElementById('final-wpm');
const finalAccuracy = document.getElementById('final-accuracy');
const initialsInput = document.getElementById('initials');
const submitBtn = document.getElementById('submit-score');
const restartBtn = document.getElementById('restart-btn');
const leaderboardList = document.getElementById('leaderboard-list');

// ===== HELPER FUNCTIONS =====
function randomMeme() {
  return MEMES[Math.floor(Math.random() * MEMES.length)];
}

function obscureText(text, probability = 0.3) {
  return text.split('').map(ch => {
    if (ch === ' ') return ch;
    return Math.random() < probability ? '_' : ch;
  }).join('');
}

function buildDisplay(original, masked, typedIndex) {
  let html = '';
  for (let i = 0; i < original.length; i++) {
    let cls = 'char';
    let displayChar = masked[i];
    if (i < typedIndex) {
      // already typed
      if (original[i] === state.typedCorrectUpTo[i]) {
        cls += ' correct';
        displayChar = original[i];
      } else {
        cls += ' wrong';
        displayChar = original[i];
      }
    } else if (masked[i] === '_') {
      cls += ' masked';
      displayChar = '_';
    }
    html += `<span class="${cls}">${displayChar}</span>`;
  }
  return html;
}

function updateStats() {
  if (state.phase === 'playing') {
    const elapsedMinutes = (Date.now() - state.startTime) / 60000;
    const wpm = elapsedMinutes > 0 ? Math.round((state.correctChars / 5) / elapsedMinutes) : 0;
    state.wpm = wpm;
    wpmEl.textContent = wpm;
    const acc = state.totalKeystrokes > 0 ? Math.round((state.correctChars / state.totalKeystrokes) * 100) : 100;
    state.accuracy = acc;
    accuracyEl.textContent = acc;
  }
}

function endGame() {
  clearInterval(state.timerInterval);
  state.phase = 'finished';
  hiddenInput.blur();
  // Calculate final stats
  const elapsedMinutes = (Date.now() - state.startTime) / 60000;
  const wpm = elapsedMinutes > 0 ? Math.round((state.correctChars / 5) / elapsedMinutes) : 0;
  const acc = state.totalKeystrokes > 0 ? Math.round((state.correctChars / state.totalKeystrokes) * 100) : 100;
  state.wpm = wpm;
  state.accuracy = acc;
  finalWpm.textContent = wpm;
  finalAccuracy.textContent = acc;
  overlay.classList.remove('hidden');
  fetchLeaderboard();
}

function fetchLeaderboard() {
  fetch('/leaderboard')
    .then(r => r.json())
    .then(data => {
      leaderboardList.innerHTML = '';
      data.forEach((entry, i) => {
        const li = document.createElement('li');
        li.textContent = `${entry.name} - ${Math.round(entry.wpm)} WPM (${Math.round(entry.accuracy)}%)`;
        leaderboardList.appendChild(li);
      });
    })
    .catch(() => {});
}

function submitScore() {
  const name = initialsInput.value.trim().toUpperCase().slice(0, 3) || 'AAA';
  fetch('/score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, wpm: state.wpm, accuracy: state.accuracy })
  })
  .then(r => r.json())
  .then(() => fetchLeaderboard())
  .catch(() => {});
}

function startGame() {
  // Reset state
  clearInterval(state.timerInterval);
  state.phase = 'idle';
  state.typedIndex = 0;
  state.correctChars = 0;
  state.totalKeystrokes = 0;
  state.timeLeft = 30;
  state.wpm = 0;
  state.accuracy = 100;
  overlay.classList.add('hidden');
  timerEl.textContent = state.timeLeft;
  wpmEl.textContent = '0';
  accuracyEl.textContent = '100';
  
  // Pick a new meme
  state.originalText = randomMeme();
  state.maskedText = obscureText(state.originalText);
  state.typedCorrectUpTo = [];
  
  // Render initial masked display
  memeTextEl.innerHTML = buildDisplay(state.originalText, state.maskedText, 0);
  
  // Start
  state.phase = 'playing';
  state.startTime = Date.now();
  hiddenInput.value = '';
  hiddenInput.focus();
  
  // Timer
  state.timerInterval = setInterval(() => {
    state.timeLeft -= 1;
    timerEl.textContent = state.timeLeft;
    if (state.timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

// ===== INPUT HANDLING =====
hiddenInput.addEventListener('keydown', function(e) {
  if (state.phase !== 'playing') return;
  
  // Prevent default for special keys we handle
  if (e.key === 'Backspace') {
    e.preventDefault();
    if (state.typedIndex > 0) {
      state.typedIndex--;
      state.typedCorrectUpTo.pop();
      // Recalculate correctChars
      state.correctChars = state.typedCorrectUpTo.filter((ch, i) => ch === state.originalText[i]).length;
      memeTextEl.innerHTML = buildDisplay(state.originalText, state.maskedText, state.typedIndex);
    }
    return;
  }
  
  // Only accept printable characters
  if (e.key.length === 1 && state.typedIndex < state.originalText.length) {
    e.preventDefault();
    const expected = state.originalText[state.typedIndex];
    const typed = e.key;
    state.totalKeystrokes++;
    state.typedCorrectUpTo.push(typed);
    if (typed === expected) {
      state.correctChars++;
    }
    state.typedIndex++;
    
    // Update display
    memeTextEl.innerHTML = buildDisplay(state.originalText, state.maskedText, state.typedIndex);
    updateStats();
    
    // Check if completed
    if (state.typedIndex === state.originalText.length) {
      endGame();
    }
  }
});

// Prevent context menu on hidden input
document.addEventListener('contextmenu', e => e.preventDefault());

// ===== EVENT LISTENERS =====
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
submitBtn.addEventListener('click', submitScore);

// Auto-focus hidden input when clicking anywhere on the page (except buttons)
document.addEventListener('click', function(e) {
  if (state.phase === 'playing' && e.target.tagName !== 'BUTTON') {
    hiddenInput.focus();
  }
});

// ===== INITIAL LOAD =====
// Show a random meme on page load as preview
const previewText = randomMeme();
state.originalText = previewText;
state.maskedText = obscureText(previewText);
memeTextEl.innerHTML = buildDisplay(previewText, state.maskedText, 0);
fetchLeaderboard();
