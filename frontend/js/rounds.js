const API_URL = "https://brainbattle-i8m8.onrender.com/api";

const token =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

const competitionSelect = document.getElementById("competitionSelect");
const roundTableBody = document.getElementById("roundTableBody");
const pageMessage = document.getElementById("pageMessage");

const createAllRoundsButton = document.getElementById("createAllRoundsButton");
const refreshButton = document.getElementById("refreshButton");

let currentRounds = [];

const standardRounds = [
    {
        round_number: 1,
        round_name: "Preliminary Round",
        total_questions: 20
    },
    {
        round_number: 2,
        round_name: "Technical Round",
        total_questions: 15
    },
    {
        round_number: 3,
        round_name: "Final Round",
        total_questions: 10
    }
];

// AUTHENTICATION

if (!token) {
    window.location.href = "../login.html";
}

// API REQUEST HELPER

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}

// MESSAGE

function showMessage(message, type = "success") {
    pageMessage.textContent = message;
    pageMessage.className = `alert alert-${type}`;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    setTimeout(() => {
        pageMessage.classList.add("d-none");
    }, 4000);
}

// LOAD COMPETITIONS

async function loadCompetitions() {
    try {
        const data = await apiRequest(`${API_URL}/competitions`);

        const competitions = data.competitions || [];

        competitionSelect.innerHTML =
            '<option value="">Select Competition</option>';

        competitions.forEach(competition => {
            const option = document.createElement("option");

            option.value = competition.competition_id;
            option.textContent = competition.competition_name;

            competitionSelect.appendChild(option);
        });

        // Select BRAIN BATTLE 2026 (ID 3) if available.
        if (competitions.some(c => Number(c.competition_id) === 3)) {
            competitionSelect.value = "3";
        } else if (competitions.length > 0) {
            competitionSelect.value =
                String(competitions[0].competition_id);
        }

        if (competitionSelect.value) {
            await loadRounds();
        } else {
            renderEmpty("No competitions found. Create a competition first.");
        }

    } catch (error) {
        showMessage(error.message, "danger");
        renderEmpty("Unable to load competitions.");
    }
}

// LOAD ROUNDS

async function loadRounds() {
    const competitionId = competitionSelect.value;

    if (!competitionId) {
        renderEmpty("Please select a competition.");
        return;
    }

    try {
        roundTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-4">
                    Loading rounds...
                </td>
            </tr>
        `;

        const data = await apiRequest(
            `${API_URL}/rounds?competition_id=${encodeURIComponent(competitionId)}`
        );

        currentRounds = data.rounds || [];

        renderRounds();
        updateStatistics();

    } catch (error) {
        renderEmpty(error.message);
        showMessage(error.message, "danger");
    }
}

// RENDER EMPTY TABLE

function renderEmpty(message) {
    roundTableBody.innerHTML = `
        <tr>
            <td colspan="5" class="text-center text-muted py-4">
                ${escapeHTML(message)}
            </td>
        </tr>
    `;

    currentRounds = [];
    updateStatistics();
}

// SAFE HTML TEXT

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// RENDER ROUNDS

function renderRounds() {
    if (currentRounds.length === 0) {
        renderEmpty("No rounds created yet. Click Create Standard Rounds.");
        return;
    }

    roundTableBody.innerHTML = "";

    currentRounds.forEach(round => {
        const row = document.createElement("tr");

        const roundNumber = Number(round.round_number);
        const roundName = round.round_name;
        const questionCount = Number(round.total_questions);
        const status = round.status || "upcoming";

        row.innerHTML = `
            <td>
                <span class="round-number">
                    ROUND ${String(roundNumber).padStart(2, "0")}
                </span>
            </td>

            <td>
                <strong>${escapeHTML(roundName)}</strong>
            </td>

            <td>
                ${questionCount} Questions
            </td>

            <td>
                <span class="status-badge status-${escapeHTML(status)}">
                    ${escapeHTML(status)}
                </span>
            </td>

            <td>
                <div class="d-flex gap-2 align-items-center">

                    <select
                        class="form-select action-select"
                        onchange="updateRoundStatus(${Number(round.round_id)}, this.value)"
                        aria-label="Change round status"
                    >
                        <option value="upcoming" ${status === "upcoming" ? "selected" : ""}>
                            Upcoming
                        </option>

                        <option value="active" ${status === "active" ? "selected" : ""}>
                            Active
                        </option>

                        <option value="completed" ${status === "completed" ? "selected" : ""}>
                            Completed
                        </option>
                    </select>

                    <button
                        class="delete-button"
                        onclick="deleteRound(${Number(round.round_id)})"
                        title="Delete Round"
                    >
                        <i class="bi bi-trash"></i>
                    </button>

                </div>
            </td>
        `;

        roundTableBody.appendChild(row);
    });
}

// UPDATE STATISTICS

function updateStatistics() {
    document.getElementById("totalRounds").textContent =
        currentRounds.length;

    document.getElementById("upcomingRounds").textContent =
        currentRounds.filter(r => r.status === "upcoming").length;

    document.getElementById("activeRounds").textContent =
        currentRounds.filter(r => r.status === "active").length;

    document.getElementById("completedRounds").textContent =
        currentRounds.filter(r => r.status === "completed").length;
}

// CREATE ALL THREE ROUNDS

async function createAllRounds() {
    const competitionId = competitionSelect.value;

    if (!competitionId) {
        showMessage("Please select a competition first.", "warning");
        return;
    }

    const existingNumbers = currentRounds.map(
        round => Number(round.round_number)
    );

    const missingRounds = standardRounds.filter(
        round => !existingNumbers.includes(round.round_number)
    );

    if (missingRounds.length === 0) {
        showMessage("All three rounds already exist.", "info");
        return;
    }

    const confirmed = confirm(
        `Create ${missingRounds.length} missing round(s) for this competition?`
    );

    if (!confirmed) {
        return;
    }

    createAllRoundsButton.disabled = true;

    try {
        for (const round of missingRounds) {
            await apiRequest(`${API_URL}/rounds`, {
                method: "POST",
                body: JSON.stringify({
                    competition_id: Number(competitionId),
                    round_number: round.round_number
                })
            });
        }

        showMessage("Competition rounds created successfully!", "success");

        await loadRounds();

    } catch (error) {
        showMessage(error.message, "danger");
        await loadRounds();

    } finally {
        createAllRoundsButton.disabled = false;
    }
}

// UPDATE ROUND STATUS

async function updateRoundStatus(roundId, status) {
    try {
        await apiRequest(`${API_URL}/rounds/${roundId}`, {
            method: "PUT",
            body: JSON.stringify({ status })
        });

        showMessage("Round status updated successfully.", "success");

        await loadRounds();

    } catch (error) {
        showMessage(error.message, "danger");
        await loadRounds();
    }
}

// DELETE ROUND

async function deleteRound(roundId) {
    const confirmed = confirm(
        "Are you sure you want to delete this round?"
    );

    if (!confirmed) {
        return;
    }

    try {
        await apiRequest(`${API_URL}/rounds/${roundId}`, {
            method: "DELETE"
        });

        showMessage("Round deleted successfully.", "success");

        await loadRounds();

    } catch (error) {
        showMessage(error.message, "danger");
    }
}

// EVENT LISTENERS

competitionSelect.addEventListener("change", loadRounds);

createAllRoundsButton.addEventListener("click", createAllRounds);

refreshButton.addEventListener("click", loadRounds);

// LOGOUT

document.getElementById("logoutButton").addEventListener("click", () => {
    const confirmed = confirm("Are you sure you want to logout?");

    if (confirmed) {
        localStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminToken");

        window.location.href = "../login.html";
    }
});

// INITIALIZE PAGE

loadCompetitions();