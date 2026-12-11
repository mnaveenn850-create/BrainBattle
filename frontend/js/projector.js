const API_URL = "https://brainbattle-i8m8.onrender.com/api";

// ==========================================
// AUTHENTICATION
// ==========================================

const token =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

// ==========================================
// PROJECTOR VARIABLES
// ==========================================

let competitions = [];
let rounds = [];
let questions = [];

let currentCompetition = null;
let currentRound = null;

let currentQuestionIndex = 0;

let countdownInterval = null;
let timeRemaining = 15;

let isPaused = false;
let timerFinished = false;
let answerRevealed = false;

let quizStarted = false;
let revealedOptions = 0;

// ==========================================
// AUDIO SETTINGS
// ==========================================

const COUNTDOWN_AUDIO_PATH = "../assets/sounds/countdown.mp3";

let activeAudios = [];

// ==========================================
// HTML ELEMENTS
// ==========================================

const competitionName = document.getElementById("competitionName");
const roundName = document.getElementById("roundName");
const questionNumber = document.getElementById("questionNumber");

const questionContent = document.getElementById("questionContent");
const questionText = document.getElementById("questionText");

const optionA = document.getElementById("optionA");
const optionB = document.getElementById("optionB");
const optionC = document.getElementById("optionC");
const optionD = document.getElementById("optionD");

const optionCardA = document.getElementById("optionCardA");
const optionCardB = document.getElementById("optionCardB");
const optionCardC = document.getElementById("optionCardC");
const optionCardD = document.getElementById("optionCardD");

const optionCards = [
    optionCardA,
    optionCardB,
    optionCardC,
    optionCardD
];

const questionMarks = document.getElementById("questionMarks");
const countdown = document.getElementById("countdown");

const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");
const fullscreenButton = document.getElementById("fullscreenButton");

const startQuizButton = document.getElementById("startQuizButton");
const showNextOptionButton = document.getElementById("showNextOptionButton");
const startTimerButton = document.getElementById("startTimerButton");

const pauseButton = document.getElementById("pauseButton");
const showAnswerButton = document.getElementById("showAnswerButton");

const answerReveal = document.getElementById("answerReveal");
const correctAnswerText = document.getElementById("correctAnswerText");

const waitingMessage = document.getElementById("waitingMessage");
const timerStatus = document.getElementById("timerStatus");

// ==========================================
// API REQUEST
// ==========================================

async function apiRequest(endpoint) {

    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
    });

    const result = await response.json();

    if (!response.ok || result.success === false) {
        throw new Error(result.message || "API request failed");
    }

    return result;
}

// ==========================================
// EXTRACT API DATA
// ==========================================

function extractArray(result, key) {

    if (Array.isArray(result)) {
        return result;
    }

    if (Array.isArray(result[key])) {
        return result[key];
    }

    if (Array.isArray(result.data)) {
        return result.data;
    }

    return [];
}

// ==========================================
// LOAD COMPETITIONS
// ==========================================

async function loadCompetitions() {

    try {

        const result = await apiRequest("/competitions");

        competitions = extractArray(result, "competitions");

        if (competitions.length === 0) {
            showWaitingMessage("No competitions available.");
            return;
        }

        currentCompetition = competitions[0];

        competitionName.textContent =
            currentCompetition.competition_name || "BRAIN BATTLE";

        await loadRounds();

    } catch (error) {

        console.error("Competition loading error:", error);

        showWaitingMessage(error.message);

    }
}

// ==========================================
// LOAD ROUNDS
// ==========================================

async function loadRounds() {

    try {

        const result = await apiRequest(
            `/projector/rounds?competition_id=${currentCompetition.competition_id}`
        );

        rounds = extractArray(result, "rounds");

        const availableRound = rounds.find(round =>
            Number(round.questions_added) > 0
        );

        if (!availableRound) {
            showWaitingMessage("No questions available for this competition.");
            return;
        }

        currentRound = availableRound;

        roundName.textContent =
            currentRound.round_name ||
            `Round ${currentRound.round_number || currentRound.round_id}`;

        await loadQuestions();

    } catch (error) {

        console.error("Round loading error:", error);

        showWaitingMessage(error.message);

    }
}

// ==========================================
// LOAD QUESTIONS
// ==========================================

async function loadQuestions() {

    try {

        const result = await apiRequest(
            `/projector/questions?round_id=${currentRound.round_id}`
        );

        questions = extractArray(result, "questions");

        if (questions.length === 0) {
            showWaitingMessage("No questions found in this round.");
            return;
        }

        currentQuestionIndex = 0;

        hideWaitingMessage();

        prepareQuestion();

        startQuizButton.disabled = false;

    } catch (error) {

        console.error("Question loading error:", error);

        showWaitingMessage(error.message);

    }
}

// ==========================================
// PREPARE QUESTION
// ==========================================

function prepareQuestion() {

    stopCountdown();

    if (
        currentQuestionIndex < 0 ||
        currentQuestionIndex >= questions.length
    ) {
        return;
    }

    const question = questions[currentQuestionIndex];

    quizStarted = false;
    revealedOptions = 0;

    answerRevealed = false;
    timerFinished = false;
    isPaused = false;

    timeRemaining = 15;

    // Question information.

    questionNumber.textContent =
        `QUESTION ${question.question_number || currentQuestionIndex + 1}`;

    questionText.textContent = question.question_text || "";

    optionA.textContent = question.option_a || "";
    optionB.textContent = question.option_b || "";
    optionC.textContent = question.option_c || "";
    optionD.textContent = question.option_d || "";

    questionMarks.textContent = `${question.marks || 5} MARKS`;

    // Hide question until START QUIZ is clicked.

    questionContent.classList.add("question-hidden");

    // Hide all options.

    optionCards.forEach(card => {
        card.classList.add("option-hidden");
    });

    resetOptionStyles();

    // Reset answer display.

    answerReveal.style.display = "none";
    correctAnswerText.textContent = "";

    // Reset timer.

    countdown.textContent = "15";
    countdown.classList.remove("timer-warning");

    timerStatus.textContent = "READY TO START";

    // Reset buttons.

    startQuizButton.disabled = false;

    showNextOptionButton.disabled = true;
    showNextOptionButton.innerHTML =
        '<i class="bi bi-plus-circle"></i> SHOW NEXT OPTION';

    startTimerButton.disabled = true;

    pauseButton.disabled = true;
    pauseButton.innerHTML = '<i class="bi bi-pause-fill"></i> Pause';

    showAnswerButton.disabled = true;

    previousButton.disabled = currentQuestionIndex === 0;

    nextButton.disabled =
        currentQuestionIndex === questions.length - 1;

}

// ==========================================
// START QUIZ
// ==========================================

startQuizButton.addEventListener("click", () => {

    if (quizStarted) return;

    quizStarted = true;

    const question = questions[currentQuestionIndex];

    if (!question) return;

    questionContent.classList.remove("question-hidden");

    showNextOptionButton.disabled = false;

    startQuizButton.disabled = true;

    timerStatus.textContent = "DISPLAYING QUESTION";

});

// ==========================================
// SHOW OPTIONS ONE BY ONE
// ==========================================

showNextOptionButton.addEventListener("click", () => {

    if (!quizStarted || revealedOptions >= 4) {
        return;
    }

    const optionIndex = revealedOptions;

    const optionLetters = ["A", "B", "C", "D"];

    const optionCard = optionCards[optionIndex];

    optionCard.classList.remove("option-hidden");

    revealedOptions++;

    showNextOptionButton.innerHTML =
        `<i class="bi bi-plus-circle"></i> SHOW OPTION ${optionLetters[revealedOptions] || "COMPLETE"}`;

    if (revealedOptions === 4) {

        showNextOptionButton.disabled = true;

        startTimerButton.disabled = false;

        timerStatus.textContent = "ALL OPTIONS DISPLAYED";

        showNextOptionButton.innerHTML =
            '<i class="bi bi-check-circle-fill"></i> ALL OPTIONS DISPLAYED';

    }

});

// ==========================================
// START TIMER BUTTON
// ==========================================

startTimerButton.addEventListener("click", () => {

    if (revealedOptions !== 4 || timerFinished) {
        return;
    }

    startTimerButton.disabled = true;

    pauseButton.disabled = false;

    timerStatus.textContent = "TIME REMAINING";

    startCountdown();

});

// ==========================================
// PLAY AUDIO
// ==========================================

function playAudio(volume, playbackRate = 1) {

    const audio = new Audio(COUNTDOWN_AUDIO_PATH);

    audio.volume = Math.max(0, Math.min(1, volume));

    audio.playbackRate = playbackRate;

    activeAudios.push(audio);

    audio.addEventListener("ended", () => {

        activeAudios = activeAudios.filter(item => item !== audio);

    });

    audio.play().catch(error => {

        console.error(
            "Audio playback failed. Check countdown.mp3 file path:",
            error
        );

    });

    return audio;

}

// ==========================================
// STOP ALL AUDIO
// ==========================================

function stopAllAudio() {

    activeAudios.forEach(audio => {

        audio.pause();

        audio.currentTime = 0;

    });

    activeAudios = [];

}

// ==========================================
// START COUNTDOWN
// ==========================================

function startCountdown() {

    stopCountdown();

    timeRemaining = 15;

    timerFinished = false;
    isPaused = false;

    updateTimerDisplay();

    // First countdown sound.

    playAudio(0.3);

    countdownInterval = setInterval(() => {

        if (isPaused || timerFinished) {
            return;
        }

        timeRemaining--;

        updateTimerDisplay();

        if (timeRemaining > 0) {

            let volume;

            if (timeRemaining > 10) {

                volume = 0.3;

            } else if (timeRemaining > 5) {

                volume = 0.6;

            } else {

                volume = 1;

            }

            playAudio(volume);

        } else {

            finishCountdown();

        }

    }, 1000);

}

// ==========================================
// UPDATE TIMER DISPLAY
// ==========================================

function updateTimerDisplay() {

    countdown.textContent = timeRemaining;

    if (timeRemaining <= 5) {

        countdown.classList.add("timer-warning");

    } else {

        countdown.classList.remove("timer-warning");

    }

}

// ==========================================
// FINISH COUNTDOWN
// ==========================================

function finishCountdown() {

    // Stop timer interval.

    stopCountdown();

    // Stop every audio immediately.

    stopAllAudio();

    timeRemaining = 0;

    timerFinished = true;

    updateTimerDisplay();

    timerStatus.textContent = "TIME'S UP!";

    pauseButton.disabled = true;

    showAnswerButton.disabled = false;

}

// ==========================================
// STOP COUNTDOWN
// ==========================================

function stopCountdown() {

    if (countdownInterval) {

        clearInterval(countdownInterval);

        countdownInterval = null;

    }

    // Stop audio whenever countdown is stopped.

    stopAllAudio();

}

// ==========================================
// PAUSE / RESUME
// ==========================================

pauseButton.addEventListener("click", () => {

    if (timerFinished) return;

    isPaused = !isPaused;

    pauseButton.innerHTML = isPaused
        ? '<i class="bi bi-play-fill"></i> Resume'
        : '<i class="bi bi-pause-fill"></i> Pause';

    timerStatus.textContent = isPaused
        ? "TIMER PAUSED"
        : "TIME REMAINING";

    // Stop current sound while paused.

    if (isPaused) {

        stopAllAudio();

    }

});

// ==========================================
// SHOW CORRECT ANSWER
// ==========================================

showAnswerButton.addEventListener("click", () => {

    if (!timerFinished || answerRevealed) {
        return;
    }

    const question = questions[currentQuestionIndex];

    const answer = String(
        question.correct_answer || ""
    ).trim().toUpperCase();

    const optionMap = {
        A: optionCardA,
        B: optionCardB,
        C: optionCardC,
        D: optionCardD
    };

    if (optionMap[answer]) {

        optionMap[answer].classList.add("correct-option");

    }

    correctAnswerText.textContent = answer;

    answerReveal.style.display = "block";

    answerRevealed = true;

    showAnswerButton.disabled = true;

    timerStatus.textContent = "ANSWER REVEALED";

});

// ==========================================
// RESET OPTION STYLES
// ==========================================

function resetOptionStyles() {

    optionCards.forEach(card => {

        card.classList.remove("correct-option");

    });

}

// ==========================================
// NEXT QUESTION
// ==========================================

nextButton.addEventListener("click", () => {

    if (currentQuestionIndex < questions.length - 1) {

        currentQuestionIndex++;

        prepareQuestion();

    }

});

// ==========================================
// PREVIOUS QUESTION
// ==========================================

previousButton.addEventListener("click", () => {

    if (currentQuestionIndex > 0) {

        currentQuestionIndex--;

        prepareQuestion();

    }

});

// ==========================================
// FULLSCREEN
// ==========================================

fullscreenButton.addEventListener("click", async () => {

    try {

        if (!document.fullscreenElement) {

            await document.documentElement.requestFullscreen();

        } else {

            await document.exitFullscreen();

        }

    } catch (error) {

        console.error("Fullscreen error:", error);

    }

});

// ==========================================
// WAITING MESSAGE
// ==========================================

function showWaitingMessage(message) {

    if (waitingMessage) {

        waitingMessage.style.display = "flex";

        waitingMessage.textContent = message;

    }

}

function hideWaitingMessage() {

    if (waitingMessage) {

        waitingMessage.style.display = "none";

    }

}

// ==========================================
// INITIALIZE PROJECTOR
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    // Load data only.
    // Do NOT automatically start the quiz or timer.

    loadCompetitions();

});