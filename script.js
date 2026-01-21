/* ===========================
   BỘ TỪ VỰNG (50 từ)
   =========================== */
const WORD_BANK = [
    "able co nang luc",
    "abandon bo tu bo",
    "about khoang ve",
    "above o tren len tren",
    "act hanh dong dieu",
    "add them",
    "afraid so hai",
    "after sau",
    "again lai",
    "against chong lai",
    "age tuoi",
    "ago truoc day",
    "agree dong y",
    "air khong khi",
    "all tat ca",
    "allow cho phep",
    "also cung",
    "always luon",
    "among giua",
    "an mot",
    "and va",
    "anger su tuc gian",
    "animal dong vat",
    "answer dap an tra loi",
    "any bat ky",
    "appear xuat hien",
    "apple qua tao",
    "are la",
    "area khu vuc",
    "arm tay trang bi",
    "arrange sap xep",
    "arrive den",
    "art nghe thuat",
    "as nhu khi vi",
    "ask hoi",
    "at o tai",
    "atom nguyen tu",
    "baby be",
    "back lung quay lai",
    "bad xau te",
    "ball qua bong",
    "band nhom nhac day",
    "bank ngan hang bo",
    "bar quan thanh",
    "base nen co so",
    "basic co ban",
    "bat con chau gay bong",
    "be la",
    "bear chiu dung gau",
    "beat danh nhip"
];

/* ===========================
   BIẾN TOÀN CỤC
   =========================== */
let currentWords = [];
let currentWordIndex = 0;
let currentSubWordIndex = 0; // Chỉ số từ con trong cụm
let startTime = null;
let timerInterval = null;
let countdownInterval = null;
let correctWords = 0;
let totalTyped = 0;
let errors = 0;
let currentMode = 'free';
let timeRemaining = 0;
let wordCount = 50;
let soundEnabled = true;
let subWordErrors = []; // Lưu lỗi của từng từ con

/* ===========================
   AUDIO CONTEXT
   =========================== */
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(frequency, duration) {
    if (!soundEnabled) return;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

function playCorrectSound() {
    playSound(800, 0.1);
}

function playErrorSound() {
    playSound(200, 0.2);
}

/* ===========================
   ELEMENTS
   =========================== */
const wordsDisplay = document.getElementById('wordsDisplay');
const typingInput = document.getElementById('typingInput');
const resetBtn = document.getElementById('resetBtn');
const settingsBtn = document.getElementById('settingsBtn');
const leaderboardBtn = document.getElementById('leaderboardBtn');
const timeDisplay = document.getElementById('timeDisplay');
const wpmDisplay = document.getElementById('wpmDisplay');
const accuracyDisplay = document.getElementById('accuracyDisplay');
const progressDisplay = document.getElementById('progressDisplay');
const progressFill = document.getElementById('progressFill');
const bestWPM = document.getElementById('bestWPM');
const countdownDisplay = document.getElementById('countdownDisplay');
const countdown = document.getElementById('countdown');
const resultModal = document.getElementById('resultModal');
const settingsModal = document.getElementById('settingsModal');
const leaderboardModal = document.getElementById('leaderboardModal');
const playAgainBtn = document.getElementById('playAgainBtn');
const closeSettings = document.getElementById('closeSettings');
const closeLeaderboard = document.getElementById('closeLeaderboard');
const clearLeaderboard = document.getElementById('clearLeaderboard');
const soundToggle = document.getElementById('soundToggle');
const wordCountSelect = document.getElementById('wordCount');
const modeBtns = document.querySelectorAll('.mode-btn');

/* ===========================
   LOCALSTORAGE
   =========================== */
function getBestScore(mode) {
    const key = `bestScore_${mode}`;
    return parseInt(localStorage.getItem(key)) || 0;
}

function setBestScore(mode, wpm) {
    const key = `bestScore_${mode}`;
    const currentBest = getBestScore(mode);
    if (wpm > currentBest) {
        localStorage.setItem(key, wpm);
        return true;
    }
    return false;
}

function getLeaderboard() {
    const data = localStorage.getItem('leaderboard');
    return data ? JSON.parse(data) : [];
}

function addToLeaderboard(entry) {
    const leaderboard = getLeaderboard();
    leaderboard.push(entry);
    leaderboard.sort((a, b) => b.wpm - a.wpm);
    leaderboard.splice(10);
    localStorage.setItem('leaderboard', JSON.stringify(leaderboard));
}

function clearLeaderboardData() {
    localStorage.removeItem('leaderboard');
    localStorage.removeItem('bestScore_free');
    localStorage.removeItem('bestScore_1');
    localStorage.removeItem('bestScore_3');
    updateBestScore();
    showLeaderboard();
}

/* ===========================
   HÀM RANDOM TỪ
   =========================== */
function getRandomWords(count = 50) {
    const shuffled = [...WORD_BANK];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, count);
}

/* ===========================
   HIỂN THỊ TỪ
   =========================== */
function displayWords() {
    wordsDisplay.innerHTML = '';
    currentWords.forEach((word, index) => {
        const span = document.createElement('span');
        span.textContent = word;
        span.className = 'word';
        span.dataset.index = index;
        if (index === 0) {
            span.classList.add('current');
        }
        wordsDisplay.appendChild(span);
    });
}

/* ===========================
   BẮT ĐẦU GAME
   =========================== */
function startGame() {
    currentWordIndex = 0;
    currentSubWordIndex = 0;
    correctWords = 0;
    totalTyped = 0;
    errors = 0;
    startTime = null;
    subWordErrors = [];
    
    currentWords = getRandomWords(wordCount);
    displayWords();
    
    typingInput.value = '';
    typingInput.focus();
    
    updateStats();
    
    if (timerInterval) clearInterval(timerInterval);
    if (countdownInterval) clearInterval(countdownInterval);
    
    if (currentMode === '1') {
        timeRemaining = 60;
        countdownDisplay.classList.remove('hidden');
    } else if (currentMode === '3') {
        timeRemaining = 180;
        countdownDisplay.classList.remove('hidden');
    } else {
        countdownDisplay.classList.add('hidden');
    }
}

/* ===========================
   COUNTDOWN
   =========================== */
function startCountdown() {
    updateCountdownDisplay();
    countdownInterval = setInterval(() => {
        timeRemaining--;
        updateCountdownDisplay();
        if (timeRemaining <= 10) {
            countdown.classList.add('urgent');
        }
        if (timeRemaining <= 0) {
            clearInterval(countdownInterval);
            endGame();
        }
    }, 1000);
}

function updateCountdownDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    countdown.textContent = minutes > 0 
        ? `${minutes}:${seconds.toString().padStart(2, '0')}` 
        : `${seconds}s`;
}

/* ===========================
   XỬ LÝ GÕ CHỮ - CHÍNH
   =========================== */
typingInput.addEventListener('input', (e) => {
    // Bắt đầu timer
    if (!startTime && e.target.value.length > 0) {
        startTime = Date.now();
        startTimer();
        if (currentMode === '1' || currentMode === '3') {
            startCountdown();
        }
    }
    
    if (currentWordIndex >= currentWords.length) return;
    
    const wordElements = document.querySelectorAll('.word');
    const currentElement = wordElements[currentWordIndex];
    const currentPhrase = currentWords[currentWordIndex];
    const subWords = currentPhrase.split(' ');
    
    // Xóa class incorrect khi đang gõ
    currentElement.classList.remove('incorrect');
    
    // Kiểm tra dấu cách đơn (chuyển từ con)
    if (e.target.value.endsWith(' ')) {
        const typed = e.target.value.trim();
        
        if (typed.length === 0) {
            e.target.value = '';
            return;
        }
        
        // Tách các từ đã gõ
        const typedWords = typed.split(' ');
        const currentTypedWord = typedWords[typedWords.length - 1];
        
        // Kiểm tra từ hiện tại
        if (currentSubWordIndex < subWords.length) {
            const expectedWord = subWords[currentSubWordIndex];
            
            if (currentTypedWord !== expectedWord) {
                playErrorSound();
                subWordErrors.push(currentSubWordIndex);
            } else {
                playCorrectSound();
            }
            
            currentSubWordIndex++;
        }
    }
});

// Xử lý phím Tab để chuyển cụm
typingInput.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
        e.preventDefault();
        
        if (currentWordIndex >= currentWords.length) return;
        
        const wordElements = document.querySelectorAll('.word');
        const currentElement = wordElements[currentWordIndex];
        const currentPhrase = currentWords[currentWordIndex];
        const subWords = currentPhrase.split(' ');
        
        // Kiểm tra từ cuối cùng nếu chưa gõ xong
        const typed = typingInput.value.trim();
        if (typed.length > 0) {
            const typedWords = typed.split(' ');
            
            // Nếu còn từ chưa kiểm tra
            if (typedWords.length > currentSubWordIndex) {
                const lastTypedWord = typedWords[typedWords.length - 1];
                if (currentSubWordIndex < subWords.length) {
                    const expectedWord = subWords[currentSubWordIndex];
                    if (lastTypedWord !== expectedWord) {
                        subWordErrors.push(currentSubWordIndex);
                    }
                }
            }
        }
        
        // Hoàn thành cụm
        totalTyped++;
        
        const allCorrect = subWordErrors.length === 0 && typed === currentPhrase;
        
        if (allCorrect) {
            playCorrectSound();
            correctWords++;
            currentElement.classList.remove('current');
            currentElement.classList.add('correct');
        } else {
            playErrorSound();
            errors++;
            currentElement.classList.remove('current');
            currentElement.classList.add('incorrect');
        }
        
        // Reset và chuyển sang cụm mới
        currentWordIndex++;
        currentSubWordIndex = 0;
        subWordErrors = [];
        
        if (currentWordIndex < currentWords.length) {
            wordElements[currentWordIndex].classList.add('current');
        }
        
        typingInput.value = '';
        updateStats();
        
        // Kiểm tra kết thúc
        if (currentWordIndex >= currentWords.length) {
            endGame();
        }
    }
});

/* ===========================
   TIMER
   =========================== */
function startTimer() {
    timerInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        timeDisplay.textContent = elapsed + 's';
    }, 100);
}

/* ===========================
   CẬP NHẬT THỐNG KÊ
   =========================== */
function updateStats() {
    const elapsed = startTime ? Math.floor((Date.now() - startTime) / 1000) : 0;
    timeDisplay.textContent = elapsed + 's';
    
    const minutes = elapsed / 60 || 1;
    const wpm = Math.round(correctWords / minutes);
    wpmDisplay.textContent = wpm;
    
    const accuracy = totalTyped > 0 ? Math.round((correctWords / totalTyped) * 100) : 100;
    accuracyDisplay.textContent = accuracy + '%';
    
    progressDisplay.textContent = `${correctWords}/${wordCount}`;
    progressFill.style.width = (correctWords / wordCount) * 100 + '%';
}

function updateBestScore() {
    const best = getBestScore(currentMode);
    bestWPM.textContent = best;
}

/* ===========================
   KẾT THÚC GAME
   =========================== */
function endGame() {
    if (timerInterval) clearInterval(timerInterval);
    if (countdownInterval) clearInterval(countdownInterval);
    
    typingInput.blur();
    
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = elapsed / 60;
    const wpm = Math.round(correctWords / minutes);
    const accuracy = Math.round((correctWords / totalTyped) * 100);
    
    const modeText = currentMode === 'free' ? 'Free Mode' : `${currentMode} Minute`;
    addToLeaderboard({
        mode: modeText,
        wpm: wpm,
        accuracy: accuracy,
        date: new Date().toLocaleDateString('vi-VN')
    });
    
    const isNewRecord = setBestScore(currentMode, wpm);
    updateBestScore();
    
    document.getElementById('finalMode').textContent = modeText;
    document.getElementById('finalTime').textContent = elapsed + 's';
    document.getElementById('finalWPM').textContent = wpm;
    document.getElementById('finalAccuracy').textContent = accuracy + '%';
    document.getElementById('finalCorrect').textContent = correctWords;
    document.getElementById('finalErrors').textContent = errors;
    
    const newRecordBadge = document.getElementById('newRecord');
    if (isNewRecord) {
        newRecordBadge.classList.remove('hidden');
    } else {
        newRecordBadge.classList.add('hidden');
    }
    
    resultModal.classList.remove('hidden');
}

/* ===========================
   HIỂN THỊ LEADERBOARD
   =========================== */
function showLeaderboard() {
    const leaderboard = getLeaderboard();
    const content = document.getElementById('leaderboardContent');
    
    if (leaderboard.length === 0) {
        content.innerHTML = '<p style="color: var(--text-secondary);">Chưa có dữ liệu</p>';
        return;
    }
    
    content.innerHTML = leaderboard.map((entry, index) => {
        let rankClass = '';
        if (index === 0) rankClass = 'gold';
        else if (index === 1) rankClass = 'silver';
        else if (index === 2) rankClass = 'bronze';
        
        return `
            <div class="leaderboard-item ${rankClass}">
                <div class="leaderboard-rank">#${index + 1}</div>
                <div class="leaderboard-info">
                    <div>${entry.mode}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">${entry.date} • ${entry.accuracy}% accuracy</div>
                </div>
                <div class="leaderboard-wpm">${entry.wpm} WPM</div>
            </div>
        `;
    }).join('');
}

/* ===========================
   EVENT LISTENERS
   =========================== */
resetBtn.addEventListener('click', startGame);
playAgainBtn.addEventListener('click', () => {
    resultModal.classList.add('hidden');
    startGame();
});

modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMode = btn.dataset.mode;
        updateBestScore();
    });
});

settingsBtn.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
});

closeSettings.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
});

soundToggle.addEventListener('change', (e) => {
    soundEnabled = e.target.checked;
    localStorage.setItem('soundEnabled', soundEnabled);
});

wordCountSelect.addEventListener('change', (e) => {
    wordCount = parseInt(e.target.value);
    localStorage.setItem('wordCount', wordCount);
});

leaderboardBtn.addEventListener('click', () => {
    showLeaderboard();
    leaderboardModal.classList.remove('hidden');
});

closeLeaderboard.addEventListener('click', () => {
    leaderboardModal.classList.add('hidden');
});

clearLeaderboard.addEventListener('click', () => {
    if (confirm('Bạn có chắc muốn xóa toàn bộ lịch sử?')) {
        clearLeaderboardData();
    }
});

typingInput.addEventListener('paste', (e) => e.preventDefault());

/* ===========================
   KHỞI TẠO
   =========================== */
currentWords = getRandomWords(wordCount);
displayWords();
updateStats();
updateBestScore();

setTimeout(() => {
    typingInput.focus();
}, 100);

const savedSound = localStorage.getItem('soundEnabled');
if (savedSound !== null) {
    soundEnabled = savedSound === 'true';
    soundToggle.checked = soundEnabled;
}

const savedWordCount = localStorage.getItem('wordCount');
if (savedWordCount) {
    wordCount = parseInt(savedWordCount);
    wordCountSelect.value = wordCount;
}