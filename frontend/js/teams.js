// ==========================================
// BRAIN BATTLE - TEAM MANAGEMENT
// ==========================================

const API_URL = "https://brainbattle-i8m8.onrender.com/api";

const token =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

if (!token) {
    window.location.href = "../login.html";
}

// ==========================================
// DOM ELEMENTS
// ==========================================

const competitionSelect = document.getElementById("competitionSelect");
const teamTableBody = document.getElementById("teamTableBody");

const teamForm = document.getElementById("teamForm");
const teamModalElement = document.getElementById("teamModal");
const teamModal = new bootstrap.Modal(teamModalElement);

const viewTeamModal = new bootstrap.Modal(
    document.getElementById("viewTeamModal")
);

const teamModalLabel = document.getElementById("teamModalLabel");

const teamId = document.getElementById("teamId");
const teamName = document.getElementById("teamName");

const membersContainer = document.getElementById("membersContainer");
const memberCounter = document.getElementById("memberCounter");

const addMemberButton = document.getElementById("addMemberButton");
const saveTeamButton = document.getElementById("saveTeamButton");

const formMessage = document.getElementById("formMessage");

const searchTeam = document.getElementById("searchTeam");
const statusFilter = document.getElementById("statusFilter");

const refreshTeams = document.getElementById("refreshTeams");

const sidebarToggle = document.getElementById("sidebarToggle");
const adminSidebar = document.getElementById("adminSidebar");

let allTeams = [];
let currentCompetitionId = null;


// ==========================================
// API REQUEST FUNCTION
// ==========================================

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_URL}${endpoint}`, {

        ...options,

        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
            ...options.headers
        }

    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {

        localStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminToken");

        window.location.href = "../login.html";

        throw new Error("Session expired. Please login again.");

    }

    if (!response.ok) {

        throw new Error(
            data.message || "Something went wrong. Please try again."
        );

    }

    return data;
}


// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


// ==========================================
// LOAD COMPETITIONS
// ==========================================

async function loadCompetitions() {

    try {

        competitionSelect.innerHTML =
            `<option value="">Loading competitions...</option>`;

        const data = await apiRequest("/competitions");

        const competitions =
            data.competitions || data.data || [];

        competitionSelect.innerHTML = "";

        if (!competitions.length) {

            competitionSelect.innerHTML =
                `<option value="">No competitions available</option>`;

            renderEmptyTeams("Create a competition before registering teams.");

            updateStatistics([]);

            return;

        }

        competitions.forEach(competition => {

            const option = document.createElement("option");

            option.value = competition.competition_id;

            option.textContent = competition.competition_name;

            competitionSelect.appendChild(option);

        });

        currentCompetitionId = competitionSelect.value;

        await loadTeams();

    } catch (error) {

        console.error("Competition Error:", error);

        competitionSelect.innerHTML =
            `<option value="">Failed to load competitions</option>`;

        showTableMessage(error.message);

    }

}


// ==========================================
// LOAD TEAMS
// ==========================================

async function loadTeams() {

    currentCompetitionId = competitionSelect.value;

    if (!currentCompetitionId) {

        allTeams = [];

        updateStatistics([]);

        renderEmptyTeams("Please select a competition.");

        return;

    }

    try {

        showTableMessage("Loading teams...");

        const data = await apiRequest(
            `/teams?competition_id=${encodeURIComponent(currentCompetitionId)}`
        );

        allTeams = data.teams || data.data || [];

        updateStatistics(allTeams);

        renderTeams();

    } catch (error) {

        console.error("Team Loading Error:", error);

        showTableMessage(error.message);

    }

}


// ==========================================
// UPDATE STATISTICS
// ==========================================

function updateStatistics(teams) {

    document.getElementById("totalTeams").textContent =
        teams.length;

    document.getElementById("registeredTeams").textContent =
        teams.filter(team => team.status === "registered").length;

    document.getElementById("qualifiedTeams").textContent =
        teams.filter(team => team.status === "qualified").length;

    document.getElementById("eliminatedTeams").textContent =
        teams.filter(team => team.status === "eliminated").length;

}


// ==========================================
// RENDER TEAMS
// ==========================================

function renderTeams() {

    const searchValue = searchTeam.value.toLowerCase().trim();

    const selectedStatus = statusFilter.value;

    const filteredTeams = allTeams.filter(team => {

        const matchesSearch =
            String(team.team_name || "").toLowerCase().includes(searchValue) ||
            String(team.team_code || "").toLowerCase().includes(searchValue);

        const matchesStatus =
            selectedStatus === "all" ||
            team.status === selectedStatus;

        return matchesSearch && matchesStatus;

    });

    teamTableBody.innerHTML = "";

    if (!filteredTeams.length) {

        renderEmptyTeams("No teams found.");

        document.getElementById("teamCount").textContent =
            "Showing 0 teams";

        return;

    }

    filteredTeams.forEach((team, index) => {

        const members = Array.isArray(team.members)
            ? team.members
            : [];

        const status = team.status || "registered";

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>${index + 1}</td>

            <td>
                <span class="team-name-cell">
                    ${escapeHTML(team.team_name)}
                </span>
            </td>

            <td>
                <span class="team-code">
                    ${escapeHTML(team.team_code)}
                </span>
            </td>

            <td>
                <span class="member-count">
                    <i class="bi bi-people"></i>
                    ${members.length} Members
                </span>
            </td>

            <td>
                <select
                    class="form-select form-select-sm team-status-select status-${escapeHTML(status)}"
                    data-id="${team.team_id}"
                    aria-label="Team status">

                    <option value="registered"
                        ${status === "registered" ? "selected" : ""}>
                        Registered
                    </option>

                    <option value="qualified"
                        ${status === "qualified" ? "selected" : ""}>
                        Qualified
                    </option>

                    <option value="eliminated"
                        ${status === "eliminated" ? "selected" : ""}>
                        Eliminated
                    </option>

                </select>
            </td>

            <td>

                <div class="action-buttons">

                    <button class="action-btn view-btn"
                        data-action="view"
                        data-id="${team.team_id}"
                        title="View Team">

                        <i class="bi bi-eye"></i>

                    </button>

                    <button class="action-btn edit-btn"
                        data-action="edit"
                        data-id="${team.team_id}"
                        title="Edit Team">

                        <i class="bi bi-pencil"></i>

                    </button>

                    <button class="action-btn delete-btn"
                        data-action="delete"
                        data-id="${team.team_id}"
                        title="Delete Team">

                        <i class="bi bi-trash"></i>

                    </button>

                </div>

            </td>

        `;

        teamTableBody.appendChild(row);

    });

    document.getElementById("teamCount").textContent =
        `Showing ${filteredTeams.length} of ${allTeams.length} teams`;

}


// ==========================================
// EMPTY TABLE MESSAGE
// ==========================================

function renderEmptyTeams(message) {

    teamTableBody.innerHTML = `

        <tr>
            <td colspan="6" class="empty-cell">

                <i class="bi bi-people fs-3 d-block mb-2"></i>

                ${escapeHTML(message)}

            </td>
        </tr>

    `;

    document.getElementById("teamCount").textContent =
        "Showing 0 teams";

}


// ==========================================
// TABLE MESSAGE
// ==========================================

function showTableMessage(message) {

    teamTableBody.innerHTML = `

        <tr>
            <td colspan="6" class="empty-cell text-danger">
                ${escapeHTML(message)}
            </td>
        </tr>

    `;

}


// ==========================================
// ADD MEMBER INPUT
// ==========================================

function addMemberInput(member = {}) {

    const currentCount =
        membersContainer.querySelectorAll(".member-row").length;

    if (currentCount >= 4) {

        showMessage("A team can have a maximum of 4 members.", "error");

        return;

    }

    const memberRow = document.createElement("div");

    memberRow.className = "member-row";

    memberRow.innerHTML = `

        <div class="member-number">
            ${currentCount + 1}
        </div>

        <div class="member-fields">

            <input
                type="text"
                class="form-control member-name"
                placeholder="Member name *"
                maxlength="100"
                value="${escapeHTML(member.member_name || "")}"
                required>

            <input
                type="email"
                class="form-control member-email"
                placeholder="Email (optional)"
                maxlength="150"
                value="${escapeHTML(member.email || "")}">

            <input
                type="tel"
                class="form-control member-phone"
                placeholder="Phone (optional)"
                maxlength="20"
                value="${escapeHTML(member.phone || "")}">

        </div>

        <button type="button"
                class="remove-member-button"
                title="Remove member">

            <i class="bi bi-trash"></i>

        </button>

    `;

    membersContainer.appendChild(memberRow);

    updateMemberCounter();

}


// ==========================================
// UPDATE MEMBER COUNTER
// ==========================================

function updateMemberCounter() {

    const count =
        membersContainer.querySelectorAll(".member-row").length;

    memberCounter.textContent = `${count} / 4 Members`;

    addMemberButton.disabled = count >= 4;

    membersContainer.querySelectorAll(".member-row").forEach(
        (row, index) => {

            row.querySelector(".member-number").textContent =
                index + 1;

            const removeButton =
                row.querySelector(".remove-member-button");

            removeButton.style.visibility =
                count <= 2 ? "hidden" : "visible";

        }
    );

}


// ==========================================
// GET MEMBER DATA
// ==========================================

function getMemberData() {

    const rows =
        membersContainer.querySelectorAll(".member-row");

    const members = [];

    rows.forEach(row => {

        members.push({

            member_name:
                row.querySelector(".member-name").value.trim(),

            email:
                row.querySelector(".member-email").value.trim(),

            phone:
                row.querySelector(".member-phone").value.trim()

        });

    });

    return members;

}


// ==========================================
// SHOW FORM MESSAGE
// ==========================================

function showMessage(message, type) {

    formMessage.textContent = message;

    formMessage.className = `form-message ${type}`;

}


// ==========================================
// RESET TEAM FORM
// ==========================================

function resetTeamForm() {

    teamForm.reset();

    teamId.value = "";

    membersContainer.innerHTML = "";

    formMessage.textContent = "";

    formMessage.className = "form-message";

    teamModalLabel.textContent = "Register New Team";

    saveTeamButton.innerHTML =
        `<i class="bi bi-check-circle"></i> Save Team`;

    saveTeamButton.disabled = false;

    addMemberInput();
    addMemberInput();

}


// ==========================================
// OPEN ADD TEAM MODAL
// ==========================================

document.getElementById("addTeamButton").addEventListener(
    "click",
    () => {

        resetTeamForm();

    }
);


// ==========================================
// ADD MEMBER BUTTON
// ==========================================

addMemberButton.addEventListener("click", () => {

    addMemberInput();

});


// ==========================================
// REMOVE MEMBER BUTTON
// ==========================================

membersContainer.addEventListener("click", event => {

    const button = event.target.closest(".remove-member-button");

    if (!button) return;

    const count =
        membersContainer.querySelectorAll(".member-row").length;

    if (count <= 2) {

        showMessage(
            "A team must have at least 2 members.",
            "error"
        );

        return;

    }

    button.closest(".member-row").remove();

    updateMemberCounter();

    formMessage.className = "form-message";

});


// ==========================================
// SAVE TEAM - CREATE / UPDATE
// ==========================================

teamForm.addEventListener("submit", async event => {

    event.preventDefault();

    const id = teamId.value;

    const name = teamName.value.trim();

    const members = getMemberData();

    if (!currentCompetitionId) {

        showMessage("Please select a competition.", "error");

        return;

    }

    if (!name) {

        showMessage("Please enter a team name.", "error");

        return;

    }

    if (members.length < 2 || members.length > 4) {

        showMessage(
            "A team must have between 2 and 4 members.",
            "error"
        );

        return;

    }

    if (members.some(member => !member.member_name)) {

        showMessage(
            "Please enter the name of every team member.",
            "error"
        );

        return;

    }

    const payload = {

        competition_id: Number(currentCompetitionId),

        team_name: name,

        members: members

    };

    try {

        saveTeamButton.disabled = true;

        saveTeamButton.innerHTML = `
            <span class="spinner-border spinner-border-sm"></span>
            Saving...
        `;

        if (id) {

            await apiRequest(`/teams/${id}`, {

                method: "PUT",

                body: JSON.stringify(payload)

            });

            alert("Team updated successfully!");

        } else {

            await apiRequest("/teams", {

                method: "POST",

                body: JSON.stringify(payload)

            });

            alert("Team registered successfully!");

        }

        teamModal.hide();

        await loadTeams();

    } catch (error) {

        console.error("Save Team Error:", error);

        showMessage(error.message, "error");

    } finally {

        saveTeamButton.disabled = false;

        saveTeamButton.innerHTML = id
            ? `<i class="bi bi-check-circle"></i> Update Team`
            : `<i class="bi bi-check-circle"></i> Save Team`;

    }

});


// ==========================================
// VIEW TEAM
// ==========================================

function viewTeam(id) {

    const team = allTeams.find(
        item => String(item.team_id) === String(id)
    );

    if (!team) return;

    const members = Array.isArray(team.members)
        ? team.members
        : [];

    const content = document.getElementById("teamDetailsContent");

    content.innerHTML = `

        <div class="team-details-header">

            <h5>${escapeHTML(team.team_name)}</h5>

            <p>
                Team Code:
                <strong>${escapeHTML(team.team_code)}</strong>
            </p>

            <p class="mt-2">
                Status:
                <span class="status-badge status-${escapeHTML(team.status)}">
                    ${escapeHTML(team.status)}
                </span>
            </p>

        </div>

        <h6 class="team-details-section-title">
            Team Members (${members.length})
        </h6>

        ${members.map(member => `

            <div class="team-member-detail">

                <div class="team-member-avatar">
                    ${escapeHTML(
                        (member.member_name || "?").charAt(0).toUpperCase()
                    )}
                </div>

                <div>

                    <strong>
                        ${escapeHTML(member.member_name)}
                    </strong>

                    <span>
                        ${escapeHTML(member.email || "No email provided")}
                    </span>

                    <span>
                        ${escapeHTML(member.phone || "No phone provided")}
                    </span>

                </div>

            </div>

        `).join("")}

    `;

    viewTeamModal.show();

}


// ==========================================
// EDIT TEAM
// ==========================================

function editTeam(id) {

    const team = allTeams.find(
        item => String(item.team_id) === String(id)
    );

    if (!team) return;

    resetTeamForm();

    teamModalLabel.textContent = "Edit Team";

    saveTeamButton.innerHTML =
        `<i class="bi bi-check-circle"></i> Update Team`;

    teamId.value = team.team_id;

    teamName.value = team.team_name;

    membersContainer.innerHTML = "";

    const members = Array.isArray(team.members)
        ? team.members
        : [];

    members.forEach(member => {

        addMemberInput(member);

    });

    teamModal.show();

}


// ==========================================
// UPDATE TEAM STATUS
// ==========================================

async function updateTeamStatus(id, status) {

    try {

        await apiRequest(`/teams/${id}/status`, {

            method: "PATCH",

            body: JSON.stringify({
                status: status
            })

        });

        await loadTeams();

    } catch (error) {

        alert(error.message);

        await loadTeams();

    }

}


// ==========================================
// DELETE TEAM
// ==========================================

async function deleteTeam(id) {

    const team = allTeams.find(
        item => String(item.team_id) === String(id)
    );

    if (!team) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${team.team_name}"?`
    );

    if (!confirmed) return;

    try {

        await apiRequest(`/teams/${id}`, {

            method: "DELETE"

        });

        alert("Team deleted successfully!");

        await loadTeams();

    } catch (error) {

        alert(error.message);

    }

}


// ==========================================
// TABLE ACTIONS
// ==========================================

teamTableBody.addEventListener("click", event => {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const id = button.dataset.id;

    const action = button.dataset.action;

    if (action === "view") {

        viewTeam(id);

    } else if (action === "edit") {

        editTeam(id);

    } else if (action === "delete") {

        deleteTeam(id);

    }

});


// ==========================================
// STATUS CHANGE
// ==========================================

teamTableBody.addEventListener("change", event => {

    if (!event.target.classList.contains("team-status-select")) {
        return;
    }

    const id = event.target.dataset.id;

    const status = event.target.value;

    updateTeamStatus(id, status);

});


// ==========================================
// SEARCH
// ==========================================

searchTeam.addEventListener("input", () => {

    renderTeams();

});


// ==========================================
// FILTER
// ==========================================

statusFilter.addEventListener("change", () => {

    renderTeams();

});


// ==========================================
// COMPETITION CHANGE
// ==========================================

competitionSelect.addEventListener("change", () => {

    loadTeams();

});


// ==========================================
// REFRESH
// ==========================================

refreshTeams.addEventListener("click", () => {

    loadTeams();

});


// ==========================================
// SIDEBAR
// ==========================================

if (sidebarToggle && adminSidebar) {

    sidebarToggle.addEventListener("click", () => {

        adminSidebar.classList.toggle("show");

    });

}


// ==========================================
// INITIALIZE
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    loadCompetitions();

});