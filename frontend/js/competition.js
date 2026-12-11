const API_URL = "http://localhost:5000/api/competitions";

const token =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

if (!token) {
    window.location.href = "../login.html";
}

const tableBody = document.getElementById("competitionTableBody");
const competitionForm = document.getElementById("competitionForm");

const modalElement = document.getElementById("competitionModal");
const competitionModal = new bootstrap.Modal(modalElement);

const createButton = document.getElementById("openCreateModal");
const saveButton = document.getElementById("saveCompetitionButton");

let competitions = [];
let editingCompetitionId = null;

// API REQUEST
async function apiRequest(url, method = "GET", data = null) {

    const options = {
        method,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        }
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Request failed.");
    }

    return result;
}

// LOAD COMPETITIONS
async function loadCompetitions() {

    try {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    Loading competitions...
                </td>
            </tr>
        `;

        const result = await apiRequest(API_URL);

        competitions = Array.isArray(result)
            ? result
            : result.competitions || result.data || [];

        renderCompetitions();
        updateStatistics();

    } catch (error) {

        console.error(error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// SAFE HTML TEXT
function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// RENDER COMPETITIONS
function renderCompetitions() {

    const searchText =
        document.getElementById("searchCompetition")
            .value.toLowerCase().trim();

    const selectedStatus =
        document.getElementById("statusFilter").value;

    const filtered = competitions.filter(item => {

        const matchesSearch =
            String(item.competition_name)
                .toLowerCase()
                .includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            item.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    tableBody.innerHTML = "";

    if (filtered.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    No competitions found.
                </td>
            </tr>
        `;

        return;
    }

    filtered.forEach(item => {

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = item.competition_id;

        const nameCell = document.createElement("td");
        nameCell.textContent = item.competition_name;

        const dateCell = document.createElement("td");
        dateCell.textContent =
            String(item.competition_date).split("T")[0];

        const statusCell = document.createElement("td");

        const badge = document.createElement("span");
        badge.className = `badge ${getStatusClass(item.status)}`;
        badge.textContent = item.status;

        statusCell.appendChild(badge);

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.className = "btn btn-sm btn-primary me-2";
        editButton.textContent = "Edit";

        editButton.onclick = () => {
            editCompetition(item.competition_id);
        };

        const deleteButton = document.createElement("button");
        deleteButton.className = "btn btn-sm btn-danger";
        deleteButton.textContent = "Delete";

        deleteButton.onclick = () => {
            deleteCompetition(item.competition_id);
        };

        actionCell.append(editButton, deleteButton);

        row.append(
            idCell,
            nameCell,
            dateCell,
            statusCell,
            actionCell
        );

        tableBody.appendChild(row);
    });
}

// STATUS BADGE
function getStatusClass(status) {

    switch (status) {

        case "upcoming":
            return "bg-warning text-dark";

        case "active":
            return "bg-success";

        case "completed":
            return "bg-secondary";

        default:
            return "bg-light text-dark";
    }
}

// UPDATE STATISTICS
function updateStatistics() {

    document.getElementById("totalCompetitions").textContent =
        competitions.length;

    document.getElementById("upcomingCompetitions").textContent =
        competitions.filter(item => item.status === "upcoming").length;

    document.getElementById("activeCompetitions").textContent =
        competitions.filter(item => item.status === "active").length;

    document.getElementById("completedCompetitions").textContent =
        competitions.filter(item => item.status === "completed").length;
}

// OPEN CREATE MODAL
function openCreateModal() {

    editingCompetitionId = null;

    competitionForm.reset();

    document.getElementById("modalTitle").textContent =
        "Create Competition";

    saveButton.textContent = "Save Competition";

    document.getElementById("formMessage").textContent = "";

    competitionModal.show();
}

// EDIT COMPETITION
function editCompetition(id) {

    const item = competitions.find(
        competition =>
            Number(competition.competition_id) === Number(id)
    );

    if (!item) return;

    editingCompetitionId = id;

    document.getElementById("competitionName").value =
        item.competition_name;

    document.getElementById("competitionDate").value =
        String(item.competition_date).split("T")[0];

    document.getElementById("competitionStatus").value =
        item.status;

    document.getElementById("modalTitle").textContent =
        "Edit Competition";

    saveButton.textContent = "Update Competition";

    document.getElementById("formMessage").textContent = "";

    competitionModal.show();
}

// SAVE COMPETITION
async function saveCompetition(event) {

    event.preventDefault();

    const message = document.getElementById("formMessage");

    const data = {
        competition_name:
            document.getElementById("competitionName").value.trim(),

        competition_date:
            document.getElementById("competitionDate").value,

        status:
            document.getElementById("competitionStatus").value
    };

    if (
        !data.competition_name ||
        !data.competition_date ||
        !data.status
    ) {
        message.textContent = "Please fill in all fields.";
        return;
    }

    try {

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        if (editingCompetitionId) {

            await apiRequest(
                `${API_URL}/${editingCompetitionId}`,
                "PUT",
                data
            );

            alert("Competition updated successfully!");

        } else {

            await apiRequest(
                API_URL,
                "POST",
                data
            );

            alert("Competition created successfully!");
        }

        competitionModal.hide();

        competitionForm.reset();

        editingCompetitionId = null;

        await loadCompetitions();

    } catch (error) {

        message.textContent = error.message;

    } finally {

        saveButton.disabled = false;

        saveButton.textContent = editingCompetitionId
            ? "Update Competition"
            : "Save Competition";
    }
}

// DELETE COMPETITION
async function deleteCompetition(id) {

    if (!confirm("Are you sure you want to delete this competition?")) {
        return;
    }

    try {

        await apiRequest(
            `${API_URL}/${id}`,
            "DELETE"
        );

        alert("Competition deleted successfully!");

        await loadCompetitions();

    } catch (error) {

        alert(error.message);
    }
}

// SEARCH
document.getElementById("searchCompetition")
    .addEventListener("input", renderCompetitions);

// FILTER
document.getElementById("statusFilter")
    .addEventListener("change", renderCompetitions);

// CREATE BUTTON
createButton.addEventListener("click", openCreateModal);

// FORM SUBMISSION
competitionForm.addEventListener("submit", saveCompetition);

// INITIAL LOAD
loadCompetitions();