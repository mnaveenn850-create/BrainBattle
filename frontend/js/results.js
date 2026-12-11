const API_URL = "https://brainbattle-i8m8.onrender.com/api";

// ==========================================
// AUTHENTICATION
// ==========================================

const token =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

if (!token) {
    window.location.href = "../login.html";
}

// ==========================================
// VARIABLES
// ==========================================

let competitions = [];
let rounds = [];
let teams = [];

let selectedCompetition = "";
let selectedRound = "";

let isLoading = false;
let isSaving = false;

let refreshInterval = null;


// ==========================================
// API REQUEST
// ==========================================

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,

        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "API request failed.");
    }

    return data;
}


// ==========================================
// HTML ESCAPE
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// ==========================================
// LOAD COMPETITIONS
// ==========================================

async function loadCompetitions() {

    const competitionSelect =
        document.getElementById("competitionSelect");

    try {

        competitionSelect.innerHTML =
            `<option value="">Loading competitions...</option>`;

        const data = await apiRequest("/competitions");

        competitions = data.competitions || [];

        if (competitions.length === 0) {

            competitionSelect.innerHTML =
                `<option value="">No competitions available</option>`;

            return;
        }

        competitionSelect.innerHTML =
            `<option value="">Select Competition</option>`;

        competitions.forEach(competition => {

            const option = document.createElement("option");

            option.value = competition.competition_id;

            option.textContent =
                competition.competition_name ||
                competition.name ||
                `Competition ${competition.competition_id}`;

            competitionSelect.appendChild(option);

        });

    } catch (error) {

        console.error("Load Competitions Error:", error);

        competitionSelect.innerHTML =
            `<option value="">Failed to load competitions</option>`;

        alert(error.message);
    }
}


// ==========================================
// LOAD ROUNDS
// ==========================================

async function loadRounds() {

    const roundSelect =
        document.getElementById("roundSelect");

    roundSelect.innerHTML =
        `<option value="">Loading rounds...</option>`;

    try {

        const data = await apiRequest(
            `/rounds?competition_id=${selectedCompetition}`
        );

        rounds = data.rounds || [];

        roundSelect.innerHTML =
            `<option value="">Select Round</option>`;

        if (rounds.length === 0) {

            roundSelect.innerHTML =
                `<option value="">No rounds available</option>`;

            return;
        }

        rounds.forEach(round => {

            const option = document.createElement("option");

            option.value = round.round_id;

            option.textContent =
                `Round ${round.round_number} - ${round.round_name}`;

            roundSelect.appendChild(option);

        });

        roundSelect.value = rounds[0].round_id;

        selectedRound = String(rounds[0].round_id);

        await loadTeams();

        await loadScoreData();

    } catch (error) {

        console.error("Load Rounds Error:", error);

        roundSelect.innerHTML =
            `<option value="">Failed to load rounds</option>`;

        alert(error.message);
    }
}


// ==========================================
// LOAD TEAMS
// ==========================================

async function loadTeams() {

    const tbody =
        document.getElementById("teamsScoreTableBody");

    tbody.innerHTML = `
        <tr>
            <td colspan="4" class="text-center py-4">
                Loading teams...
            </td>
        </tr>
    `;

    try {

        const data = await apiRequest(
            `/teams?competition_id=${selectedCompetition}`
        );

        teams = data.teams || [];

        if (teams.length === 0) {

            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-4">
                        No teams registered in this competition.
                    </td>
                </tr>
            `;

            document.getElementById("totalTeams").textContent = 0;

            return;
        }

        document.getElementById("totalTeams").textContent =
            teams.length;

        renderTeams();

    } catch (error) {

        console.error("Load Teams Error:", error);

        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-danger py-4">
                    Failed to load teams.
                </td>
            </tr>
        `;
    }
}


// ==========================================
// RENDER TEAM SCORE MANAGEMENT
// ==========================================

function renderTeams(scoreMap = {}) {

    const tbody =
        document.getElementById("teamsScoreTableBody");

    if (teams.length === 0) return;

    tbody.innerHTML = "";

    teams.forEach(team => {

        const score = Number(scoreMap[team.team_id]) || 0;

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <strong>${escapeHTML(team.team_name)}</strong>
            </td>

            <td>
                ${escapeHTML(team.team_code)}
            </td>

            <td>
                <span class="badge bg-primary">
                    ${score} Points
                </span>
            </td>

            <td>
                <div class="d-flex gap-2 flex-wrap">

                    <button
                        class="btn btn-success btn-sm add-score-button"
                        data-team-id="${team.team_id}"
                        ${isSaving ? "disabled" : ""}
                    >
                        <i class="bi bi-plus-circle"></i>
                        +5 POINTS
                    </button>

                    <button
                        class="btn btn-danger btn-sm remove-score-button"
                        data-team-id="${team.team_id}"
                        ${isSaving ? "disabled" : ""}
                    >
                        <i class="bi bi-dash-circle"></i>
                        −5 POINTS
                    </button>

                </div>
            </td>
        `;

        tbody.appendChild(row);

    });
}


// ==========================================
// LOAD SCORE DATA
// ==========================================

async function loadScoreData() {

    if (!selectedCompetition || isLoading) return;

    isLoading = true;

    try {

        const [
            overallData,
            roundData,
            currentRoundData
        ] = await Promise.all([

            apiRequest(
                `/results?competition_id=${selectedCompetition}`
            ),

            apiRequest(
                `/results/rounds?competition_id=${selectedCompetition}`
            ),

            selectedRound
                ? apiRequest(
                    `/results/manual/leaderboard?competition_id=${selectedCompetition}&round_id=${selectedRound}`
                )
                : Promise.resolve({ results: [] })

        ]);

        renderCurrentRoundLeaderboard(
            currentRoundData.results || []
        );

        renderOverallLeaderboard(
            roundData.results || []
        );

        updateStatistics(
            overallData.results || []
        );

        const scoreMap = {};

        (currentRoundData.results || []).forEach(team => {

            scoreMap[team.team_id] =
                Number(team.total_marks) || 0;

        });

        renderTeams(scoreMap);

    } catch (error) {

        console.error("Load Score Data Error:", error);

    } finally {

        isLoading = false;
    }
}


// ==========================================
// CURRENT ROUND LEADERBOARD
// ==========================================

function renderCurrentRoundLeaderboard(results) {

    const tbody =
        document.getElementById("resultsTableBody");

    if (results.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="3" class="text-center py-4">
                    No scores available for this round.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = "";

    results.forEach((team, index) => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <strong>#${index + 1}</strong>
            </td>

            <td>
                ${escapeHTML(team.team_name)}
            </td>

            <td>
                <strong>${Number(team.total_marks) || 0}</strong>
            </td>
        `;

        tbody.appendChild(row);

    });
}


// ==========================================
// OVERALL LEADERBOARD
// ==========================================

function renderOverallLeaderboard(results) {

    const tbody =
        document.getElementById("roundResultsTableBody");

    const scoreMap = {};

    teams.forEach(team => {

        scoreMap[team.team_id] = {
            team_name: team.team_name,
            round1: 0,
            round2: 0,
            round3: 0,
            total: 0
        };

    });

    results.forEach(result => {

        const teamId = result.team_id;

        if (!scoreMap[teamId]) return;

        const marks = Number(result.total_marks) || 0;

        const roundNumber = Number(result.round_number);

        if (roundNumber === 1) {
            scoreMap[teamId].round1 += marks;
        }

        if (roundNumber === 2) {
            scoreMap[teamId].round2 += marks;
        }

        if (roundNumber === 3) {
            scoreMap[teamId].round3 += marks;
        }

        scoreMap[teamId].total += marks;

    });

    const leaderboard = Object.values(scoreMap);

    leaderboard.sort((a, b) => b.total - a.total);

    if (leaderboard.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4">
                    No teams available.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = "";

    leaderboard.forEach((team, index) => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <strong>#${index + 1}</strong>
            </td>

            <td>
                ${escapeHTML(team.team_name)}
            </td>

            <td>${team.round1}</td>

            <td>${team.round2}</td>

            <td>${team.round3}</td>

            <td>
                <strong>${team.total}</strong>
            </td>
        `;

        tbody.appendChild(row);

    });
}


// ==========================================
// UPDATE STATISTICS
// ==========================================

function updateStatistics(results) {

    const totalTeams = teams.length;

    let teamsScored = 0;

    let totalPoints = 0;

    let highestScore = 0;

    results.forEach(team => {

        const score = Number(team.total_marks) || 0;

        totalPoints += score;

        if (score > 0) {
            teamsScored++;
        }

        if (score > highestScore) {
            highestScore = score;
        }

    });

    document.getElementById("totalTeams").textContent =
        totalTeams;

    document.getElementById("totalCorrect").textContent =
        teamsScored;

    document.getElementById("totalWrong").textContent =
        totalPoints;

    document.getElementById("highestScore").textContent =
        highestScore;
}


// ==========================================
// ADD MANUAL 5 POINTS
// ==========================================

async function addManualScore(teamId) {

    if (isSaving) return;

    if (!selectedCompetition || !selectedRound) {

        alert("Please select a competition and round.");

        return;
    }

    const team = teams.find(
        item => Number(item.team_id) === Number(teamId)
    );

    if (!team) {

        alert("Team not found.");

        return;
    }

    const confirmScore = confirm(
        `Are you sure you want to award 5 points to ${team.team_name}?`
    );

    if (!confirmScore) return;

    isSaving = true;

    setScoreButtonsDisabled(true);

    try {

        const data = await apiRequest("/results/manual", {

            method: "POST",

            body: JSON.stringify({

                competition_id: Number(selectedCompetition),

                round_id: Number(selectedRound),

                team_id: Number(teamId)

            })

        });

        alert(
            `${data.message}\nTeam: ${team.team_name}\nAdded: +5 Points`
        );

        await loadScoreData();

    } catch (error) {

        console.error("Add Manual Score Error:", error);

        alert(error.message);

    } finally {

        isSaving = false;

        setScoreButtonsDisabled(false);

    }
}


// ==========================================
// REMOVE MANUAL 5 POINTS
// ==========================================

async function removeManualScore(teamId) {

    if (isSaving) return;

    if (!selectedCompetition || !selectedRound) {

        alert("Please select a competition and round.");

        return;
    }

    const team = teams.find(
        item => Number(item.team_id) === Number(teamId)
    );

    if (!team) {

        alert("Team not found.");

        return;
    }

    const confirmRemove = confirm(
        `Are you sure you want to remove 5 points from ${team.team_name}?\n\nThis is only for correcting an accidentally awarded score.`
    );

    if (!confirmRemove) return;

    isSaving = true;

    setScoreButtonsDisabled(true);

    try {

        const data = await apiRequest("/results/manual/remove", {

            method: "POST",

            body: JSON.stringify({

                competition_id: Number(selectedCompetition),

                round_id: Number(selectedRound),

                team_id: Number(teamId)

            })

        });

        alert(
            `${data.message}\nTeam: ${team.team_name}\nRemoved: -5 Points\nRemaining manual score: ${data.round_total}`
        );

        await loadScoreData();

    } catch (error) {

        console.error("Remove Manual Score Error:", error);

        alert(error.message);

    } finally {

        isSaving = false;

        setScoreButtonsDisabled(false);

    }
}


// ==========================================
// ENABLE / DISABLE SCORE BUTTONS
// ==========================================

function setScoreButtonsDisabled(disabled) {

    document.querySelectorAll(
        ".add-score-button, .remove-score-button"
    ).forEach(button => {

        button.disabled = disabled;

    });

}


// ==========================================
// COMPETITION CHANGE
// ==========================================

document.getElementById("competitionSelect")
    .addEventListener("change", async function () {

        selectedCompetition = this.value;

        selectedRound = "";

        teams = [];

        rounds = [];

        document.getElementById("totalTeams").textContent = 0;
        document.getElementById("totalCorrect").textContent = 0;
        document.getElementById("totalWrong").textContent = 0;
        document.getElementById("highestScore").textContent = 0;

        if (!selectedCompetition) {

            document.getElementById("roundSelect").innerHTML =
                `<option value="">Select a competition first</option>`;

            document.getElementById("teamsScoreTableBody").innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-4">
                        Select a competition and round.
                    </td>
                </tr>
            `;

            return;
        }

        await loadRounds();

    });


// ==========================================
// ROUND CHANGE
// ==========================================

document.getElementById("roundSelect")
    .addEventListener("change", async function () {

        selectedRound = this.value;

        if (!selectedRound) return;

        await loadScoreData();

    });


// ==========================================
// SCORE BUTTON CLICK
// ==========================================

document.getElementById("teamsScoreTableBody")
    .addEventListener("click", async function (event) {

        const addButton =
            event.target.closest(".add-score-button");

        const removeButton =
            event.target.closest(".remove-score-button");

        if (addButton) {

            await addManualScore(addButton.dataset.teamId);

            return;
        }

        if (removeButton) {

            await removeManualScore(removeButton.dataset.teamId);

        }

    });


// ==========================================
// REFRESH BUTTON
// ==========================================

document.getElementById("refreshResults")
    .addEventListener("click", async function () {

        if (!selectedCompetition) {

            alert("Please select a competition first.");

            return;
        }

        await loadTeams();

        await loadScoreData();

    });


// ==========================================
// SIDEBAR
// ==========================================

const sidebarToggle =
    document.getElementById("sidebarToggle");

if (sidebarToggle) {

    sidebarToggle.addEventListener("click", function () {

        document.getElementById("adminSidebar")
            .classList.toggle("active");

    });

}


// ==========================================
// AUTOMATIC LEADERBOARD REFRESH
// ==========================================

function startLiveRefresh() {

    if (refreshInterval) {
        clearInterval(refreshInterval);
    }

    refreshInterval = setInterval(async () => {

        if (selectedCompetition && !isLoading && !isSaving) {

            await loadScoreData();

        }

    }, 2000);

}


// ==========================================
// INITIALIZE
// ==========================================

async function initializeResultsPage() {

    await loadCompetitions();

    startLiveRefresh();

}

initializeResultsPage();