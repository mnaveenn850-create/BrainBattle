// ==========================================
// BRAIN BATTLE - QUESTION MANAGEMENT
// ==========================================

const API_URL = "https://brainbattle-i8m8.onrender.com/api";

const token =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

// ==========================================
// HTML ELEMENTS
// ==========================================

const competitionSelect = document.getElementById("competitionSelect");
const roundSelect = document.getElementById("roundSelect");

const questionTableBody = document.getElementById("questionTableBody");

const totalQuestionsElement = document.getElementById("totalQuestions");
const questionsAddedElement = document.getElementById("questionsAdded");
const questionsRemainingElement = document.getElementById("questionsRemaining");
const questionCountElement = document.getElementById("questionCount");

const questionListSubtitle = document.getElementById("questionListSubtitle");
const searchQuestion = document.getElementById("searchQuestion");

const questionModalElement = document.getElementById("questionModal");
const questionForm = document.getElementById("questionForm");

const questionIdInput = document.getElementById("questionId");
const questionTextInput = document.getElementById("questionText");

const optionAInput = document.getElementById("optionA");
const optionBInput = document.getElementById("optionB");
const optionCInput = document.getElementById("optionC");
const optionDInput = document.getElementById("optionD");

const correctAnswerInput = document.getElementById("correctAnswer");

const formMessage = document.getElementById("formMessage");
const saveQuestionButton = document.getElementById("saveQuestionButton");

const addQuestionButton = document.getElementById("addQuestionButton");
const refreshQuestionsButton = document.getElementById("refreshQuestions");

const sidebarToggle = document.getElementById("sidebarToggle");
const adminSidebar = document.getElementById("adminSidebar");

// ==========================================
// GLOBAL VARIABLES
// ==========================================

let competitionList = [];
let roundList = [];
let questionList = [];

let currentQuestionLimit = 0;

let questionModal = null;

// ==========================================
// CHECK ADMIN LOGIN
// ==========================================

if (!token) {
    window.location.href = "../login.html";
}

// ==========================================
// API REQUEST FUNCTION
// ==========================================

async function apiRequest(endpoint, method = "GET", body = null) {

    const options = {
        method: method,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    try {

        const response = await fetch(`${API_URL}${endpoint}`, options);

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {

            localStorage.removeItem("adminToken");
            sessionStorage.removeItem("adminToken");

            window.location.href = "../login.html";

            throw new Error("Session expired. Please login again.");
        }

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;

    } catch (error) {

        console.error("API Error:", error);

        throw error;
    }
}

// ==========================================
// SHOW MESSAGE
// ==========================================

function showMessage(message, type = "danger") {

    if (!formMessage) return;

    formMessage.className = `alert alert-${type}`;
    formMessage.textContent = message;
    formMessage.classList.remove("d-none");
}

// ==========================================
// HIDE MESSAGE
// ==========================================

function hideMessage() {

    if (!formMessage) return;

    formMessage.textContent = "";
    formMessage.classList.add("d-none");
}

// ==========================================
// INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async function () {

    questionModal = new bootstrap.Modal(questionModalElement);

    await loadCompetitions();

});

// ==========================================
// LOAD COMPETITIONS
// ==========================================

async function loadCompetitions() {

    try {

        competitionSelect.innerHTML = `
            <option value="">Loading competitions...</option>
        `;

        const data = await apiRequest("/competitions");

        competitionList = data.competitions || data.data || [];

        competitionSelect.innerHTML = "";

        if (competitionList.length === 0) {

            competitionSelect.innerHTML = `
                <option value="">No competitions available</option>
            `;

            roundSelect.innerHTML = `
                <option value="">Select a competition first</option>
            `;

            showEmptyState("No competitions found.");

            return;
        }

        competitionList.forEach(competition => {

            const option = document.createElement("option");

            option.value = competition.competition_id;
            option.textContent = competition.competition_name;

            competitionSelect.appendChild(option);

        });

        // Automatically select the first competition.
        competitionSelect.value = competitionList[0].competition_id;

        await loadRounds();

    } catch (error) {

        console.error("Competition loading error:", error);

        competitionSelect.innerHTML = `
            <option value="">Unable to load competitions</option>
        `;

        showEmptyState(error.message);

    }
}

// ==========================================
// LOAD ROUNDS
// ==========================================

async function loadRounds() {

    try {

        const competitionId = competitionSelect.value;

        roundSelect.innerHTML = `
            <option value="">Loading rounds...</option>
        `;

        currentQuestionLimit = 0;

        if (!competitionId) {

            roundSelect.innerHTML = `
                <option value="">Select a competition first</option>
            `;

            showEmptyState("Please select a competition.");

            return;
        }

        const data = await apiRequest(
            `/rounds?competition_id=${competitionId}`
        );

        roundList = data.rounds || data.data || [];

        roundSelect.innerHTML = "";

        if (roundList.length === 0) {

            roundSelect.innerHTML = `
                <option value="">No rounds available</option>
            `;

            showEmptyState("No rounds found for this competition.");

            return;
        }

        roundList.forEach(round => {

            const option = document.createElement("option");

            option.value = round.round_id;

            option.textContent =
                `${round.round_name} (${round.total_questions} Questions)`;

            roundSelect.appendChild(option);

        });

        // Automatically select the first round.
        roundSelect.value = roundList[0].round_id;

        // Set the question limit for the selected round.
        currentQuestionLimit = getQuestionLimitFromSelection();

        await loadQuestions();

    } catch (error) {

        console.error("Round loading error:", error);

        roundSelect.innerHTML = `
            <option value="">Unable to load rounds</option>
        `;

        showEmptyState(error.message);

    }
}

// ==========================================
// GET QUESTION LIMIT
// ==========================================

function getQuestionLimitFromSelection() {

    const selectedRoundId = roundSelect.value;

    const selectedRound = roundList.find(
        round => String(round.round_id) === String(selectedRoundId)
    );

    if (!selectedRound) {
        return 0;
    }

    return Number(selectedRound.total_questions) || 0;
}

// ==========================================
// LOAD QUESTIONS
// ==========================================

async function loadQuestions() {

    try {

        const roundId = roundSelect.value;

        if (!roundId) {

            showEmptyState("Please select a round.");

            return;
        }

        questionTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    Loading questions...
                </td>
            </tr>
        `;

        const data = await apiRequest(
            `/questions?round_id=${roundId}`
        );

        questionList = data.questions || data.data || [];

        renderQuestions();

        updateQuestionStatistics();

    } catch (error) {

        console.error("Question loading error:", error);

        showEmptyState(error.message);

    }
}

// ==========================================
// DISPLAY QUESTIONS
// ==========================================

function renderQuestions() {

    questionTableBody.innerHTML = "";

    const searchText = searchQuestion
        ? searchQuestion.value.toLowerCase().trim()
        : "";

    const filteredQuestions = questionList.filter(question => {

        return question.question_text
            .toLowerCase()
            .includes(searchText);

    });

    if (filteredQuestions.length === 0) {

        showEmptyState("No questions found.");

        return;
    }

    filteredQuestions.forEach((question, index) => {

        const row = document.createElement("tr");

        const correctAnswer = question.correct_answer
            ? question.correct_answer.toUpperCase()
            : "";

        row.innerHTML = `
            <td>${question.question_number || index + 1}</td>

            <td class="question-text-cell">
                ${escapeHTML(question.question_text)}
            </td>

            <td>
                <div class="small">
                    <div>A. ${escapeHTML(question.option_a)}</div>
                    <div>B. ${escapeHTML(question.option_b)}</div>
                    <div>C. ${escapeHTML(question.option_c)}</div>
                    <div>D. ${escapeHTML(question.option_d)}</div>
                </div>
            </td>

            <td>
                <span class="badge bg-success">
                    ${correctAnswer || "Not available"}
                </span>
            </td>

            <td>
                ${question.marks || 5}
            </td>

            <td>
                <button
                    class="btn btn-sm btn-primary me-1 edit-question"
                    data-id="${question.question_id}">
                    <i class="bi bi-pencil"></i>
                </button>

                <button
                    class="btn btn-sm btn-danger delete-question"
                    data-id="${question.question_id}">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;

        questionTableBody.appendChild(row);

    });

    // Edit buttons
    document.querySelectorAll(".edit-question").forEach(button => {

        button.addEventListener("click", function () {

            const id = this.dataset.id;

            editQuestion(id);

        });

    });

    // Delete buttons
    document.querySelectorAll(".delete-question").forEach(button => {

        button.addEventListener("click", function () {

            const id = this.dataset.id;

            deleteQuestion(id);

        });

    });

}

// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}

// ==========================================
// EMPTY TABLE MESSAGE
// ==========================================

function showEmptyState(message) {

    questionTableBody.innerHTML = `
        <tr>
            <td colspan="6" class="text-center text-muted py-4">
                ${escapeHTML(message)}
            </td>
        </tr>
    `;

}

// ==========================================
// UPDATE QUESTION STATISTICS
// ==========================================

function updateQuestionStatistics() {

    const totalAdded = questionList.length;

    const remaining = Math.max(
        0,
        currentQuestionLimit - totalAdded
    );

    if (totalQuestionsElement) {
        totalQuestionsElement.textContent = currentQuestionLimit;
    }

    if (questionsAddedElement) {
        questionsAddedElement.textContent = totalAdded;
    }

    if (questionsRemainingElement) {
        questionsRemainingElement.textContent = remaining;
    }

    if (questionCountElement) {
        questionCountElement.textContent =
            `${totalAdded} / ${currentQuestionLimit}`;
    }

    if (questionListSubtitle) {
        questionListSubtitle.textContent =
            `Manage questions for the selected round`;
    }

    if (addQuestionButton) {

        addQuestionButton.disabled =
            totalAdded >= currentQuestionLimit;

    }

}

// ==========================================
// OPEN ADD QUESTION MODAL
// ==========================================

function openAddQuestionModal() {

    questionForm.reset();

    questionIdInput.value = "";

    hideMessage();

    document.getElementById("questionModalLabel").textContent =
        "Add New Question";

    saveQuestionButton.innerHTML = `
        <i class="bi bi-check-circle me-1"></i>
        Save Question
    `;

    questionModal.show();

}

// ==========================================
// ADD QUESTION BUTTON
// ==========================================

if (addQuestionButton) {

    addQuestionButton.addEventListener("click", function () {

        if (questionList.length >= currentQuestionLimit) {

            alert("The question limit for this round has been reached.");

            return;
        }

        openAddQuestionModal();

    });

}

// ==========================================
// SAVE QUESTION
// ==========================================

questionForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    hideMessage();

    const questionId = questionIdInput.value;

    const roundId = roundSelect.value;

    if (!roundId) {

        showMessage("Please select a round.");

        return;
    }

    if (!questionId && questionList.length >= currentQuestionLimit) {

        showMessage("The question limit for this round has been reached.");

        return;
    }

    const questionData = {

        round_id: Number(roundId),

        question_text: questionTextInput.value.trim(),

        option_a: optionAInput.value.trim(),

        option_b: optionBInput.value.trim(),

        option_c: optionCInput.value.trim(),

        option_d: optionDInput.value.trim(),

        correct_answer: correctAnswerInput.value

    };

    if (
        !questionData.question_text ||
        !questionData.option_a ||
        !questionData.option_b ||
        !questionData.option_c ||
        !questionData.option_d ||
        !questionData.correct_answer
    ) {

        showMessage("Please fill in all question fields.");

        return;
    }

    try {

        saveQuestionButton.disabled = true;

        saveQuestionButton.textContent = "Saving...";

        if (questionId) {

            await apiRequest(
                `/questions/${questionId}`,
                "PUT",
                questionData
            );

        } else {

            await apiRequest(
                "/questions",
                "POST",
                questionData
            );

        }

        questionModal.hide();

        questionForm.reset();

        await loadQuestions();

        alert(
            questionId
                ? "Question updated successfully!"
                : "Question added successfully!"
        );

    } catch (error) {

        showMessage(error.message);

    } finally {

        saveQuestionButton.disabled = false;

        saveQuestionButton.innerHTML = `
            <i class="bi bi-check-circle me-1"></i>
            Save Question
        `;

    }

});

// ==========================================
// EDIT QUESTION
// ==========================================

function editQuestion(id) {

    const question = questionList.find(
        item => String(item.question_id) === String(id)
    );

    if (!question) {

        alert("Question not found.");

        return;
    }

    questionIdInput.value = question.question_id;

    questionTextInput.value = question.question_text;

    optionAInput.value = question.option_a;

    optionBInput.value = question.option_b;

    optionCInput.value = question.option_c;

    optionDInput.value = question.option_d;

    correctAnswerInput.value = question.correct_answer || "";

    hideMessage();

    document.getElementById("questionModalLabel").textContent =
        "Edit Question";

    saveQuestionButton.innerHTML = `
        <i class="bi bi-check-circle me-1"></i>
        Update Question
    `;

    questionModal.show();

}

// ==========================================
// DELETE QUESTION
// ==========================================

async function deleteQuestion(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this question?"
    );

    if (!confirmed) {
        return;
    }

    try {

        await apiRequest(
            `/questions/${id}`,
            "DELETE"
        );

        alert("Question deleted successfully!");

        await loadQuestions();

    } catch (error) {

        alert(error.message);

    }

}

// ==========================================
// COMPETITION CHANGE
// ==========================================

competitionSelect.addEventListener("change", async function () {

    await loadRounds();

});

// ==========================================
// ROUND CHANGE
// ==========================================

roundSelect.addEventListener("change", async function () {

    currentQuestionLimit = getQuestionLimitFromSelection();

    await loadQuestions();

});

// ==========================================
// SEARCH QUESTIONS
// ==========================================

if (searchQuestion) {

    searchQuestion.addEventListener("input", function () {

        renderQuestions();

    });

}

// ==========================================
// REFRESH QUESTIONS
// ==========================================

if (refreshQuestionsButton) {

    refreshQuestionsButton.addEventListener("click", async function () {

        await loadQuestions();

    });

}

// ==========================================
// SIDEBAR TOGGLE
// ==========================================

if (sidebarToggle && adminSidebar) {

    sidebarToggle.addEventListener("click", function () {

        adminSidebar.classList.toggle("show");

    });

}

// ==========================================
// END OF QUESTION MANAGEMENT
// ==========================================