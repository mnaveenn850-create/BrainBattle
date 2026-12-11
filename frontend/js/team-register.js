// ==========================================
// BRAIN BATTLE - PUBLIC TEAM REGISTRATION
// ==========================================

const API_URL = "https://brainbattle-i8m8.onrender.com/api";

// ==========================================
// DOM ELEMENTS
// ==========================================

const registrationForm = document.getElementById("teamRegistrationForm");

const competitionSelect = document.getElementById("competition_id");

const teamNameInput = document.getElementById("team_name");

const membersContainer = document.getElementById("membersContainer");

const addMemberBtn = document.getElementById("addMemberBtn");

const memberCount = document.getElementById("memberCount");

const submitBtn = document.getElementById("submitBtn");

const messageBox = document.getElementById("messageBox");

const successSection = document.getElementById("successSection");

const generatedTeamCode = document.getElementById("generatedTeamCode");

const copyTeamCodeBtn = document.getElementById("copyTeamCodeBtn");

const registerAnotherBtn = document.getElementById("registerAnotherBtn");


// ==========================================
// SHOW MESSAGE
// ==========================================

function showMessage(message, type = "danger") {

    messageBox.textContent = message;

    messageBox.className = `alert alert-${type}`;

    messageBox.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// ==========================================
// HIDE MESSAGE
// ==========================================

function hideMessage() {

    messageBox.textContent = "";

    messageBox.className = "alert d-none";

}


// ==========================================
// LOAD PUBLIC COMPETITIONS
// ==========================================

async function loadCompetitions() {

    competitionSelect.innerHTML = `
        <option value="">Loading competitions...</option>
    `;

    try {

        const response = await fetch(
            `${API_URL}/competitions/public`
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "Unable to load competitions."
            );

        }

        const competitions = data.competitions || [];

        competitionSelect.innerHTML = "";

        if (!competitions.length) {

            competitionSelect.innerHTML = `
                <option value="">No competitions available</option>
            `;

            competitionSelect.disabled = true;

            submitBtn.disabled = true;

            showMessage(
                "There are currently no competitions open for registration.",
                "warning"
            );

            return;

        }

        competitionSelect.disabled = false;

        competitions.forEach(competition => {

            const option = document.createElement("option");

            option.value = competition.competition_id;

            option.textContent =
                `${competition.competition_name} - ${competition.competition_date}`;

            competitionSelect.appendChild(option);

        });

        hideMessage();

    } catch (error) {

        console.error("Load Competitions Error:", error);

        competitionSelect.innerHTML = `
            <option value="">Failed to load competitions</option>
        `;

        competitionSelect.disabled = true;

        submitBtn.disabled = true;

        showMessage(
            "Unable to connect to the server. Please try again later.",
            "danger"
        );

    }

}


// ==========================================
// GET MEMBER COUNT
// ==========================================

function getMemberCount() {

    return membersContainer.querySelectorAll(".member-card").length;

}


// ==========================================
// UPDATE MEMBER COUNT
// ==========================================

function updateMemberCount() {

    const count = getMemberCount();

    memberCount.textContent = `${count} / 4 Members`;

    addMemberBtn.disabled = count >= 4;

    membersContainer.querySelectorAll(".member-card").forEach(
        (card, index) => {

            const heading = card.querySelector(".member-card-header h5");

            heading.textContent = `Member ${index + 1}`;

            const removeButton =
                card.querySelector(".remove-member-btn");

            if (removeButton) {

                removeButton.style.display =
                    count <= 2 ? "none" : "inline-block";

            }

        }
    );

}


// ==========================================
// CREATE MEMBER CARD
// ==========================================

function createMemberCard(memberNumber) {

    const card = document.createElement("div");

    card.className = "member-card";

    card.innerHTML = `

        <div class="member-card-header">

            <h5>Member ${memberNumber}</h5>

            <button
                type="button"
                class="remove-member-btn"
                title="Remove member">

                Remove

            </button>

        </div>

        <div class="row">

            <div class="col-md-4 mb-3">

                <label class="form-label">
                    Full Name <span>*</span>
                </label>

                <input
                    type="text"
                    class="form-control member-name"
                    placeholder="Enter full name"
                    maxlength="100"
                    required>

            </div>

            <div class="col-md-4 mb-3">

                <label class="form-label">
                    Email Address
                </label>

                <input
                    type="email"
                    class="form-control member-email"
                    placeholder="Enter email address"
                    maxlength="150">

            </div>

            <div class="col-md-4 mb-3">

                <label class="form-label">
                    Phone Number
                </label>

                <input
                    type="tel"
                    class="form-control member-phone"
                    placeholder="Enter phone number"
                    maxlength="20">

            </div>

        </div>

    `;

    return card;

}


// ==========================================
// ADD MEMBER
// ==========================================

addMemberBtn.addEventListener("click", () => {

    hideMessage();

    const count = getMemberCount();

    if (count >= 4) {

        showMessage(
            "A team can have a maximum of 4 members.",
            "warning"
        );

        return;

    }

    const newMember = createMemberCard(count + 1);

    membersContainer.appendChild(newMember);

    updateMemberCount();

});


// ==========================================
// REMOVE MEMBER
// ==========================================

membersContainer.addEventListener("click", event => {

    const removeButton = event.target.closest(".remove-member-btn");

    if (!removeButton) return;

    const count = getMemberCount();

    if (count <= 2) {

        showMessage(
            "A team must have at least 2 members.",
            "warning"
        );

        return;

    }

    removeButton.closest(".member-card").remove();

    updateMemberCount();

    hideMessage();

});


// ==========================================
// GET MEMBER DETAILS
// ==========================================

function getMembers() {

    const cards = membersContainer.querySelectorAll(".member-card");

    const members = [];

    cards.forEach(card => {

        const member = {

            member_name: card.querySelector(".member-name").value.trim(),

            email: card.querySelector(".member-email").value.trim(),

            phone: card.querySelector(".member-phone").value.trim()

        };

        members.push(member);

    });

    return members;

}


// ==========================================
// VALIDATE FORM
// ==========================================

function validateRegistration() {

    const competitionId = competitionSelect.value;

    const teamName = teamNameInput.value.trim();

    const members = getMembers();

    if (!competitionId) {

        showMessage("Please select a competition.");

        return false;

    }

    if (!teamName) {

        showMessage("Please enter your team name.");

        teamNameInput.focus();

        return false;

    }

    if (members.length < 2 || members.length > 4) {

        showMessage(
            "A team must have between 2 and 4 members."
        );

        return false;

    }

    if (members.some(member => !member.member_name)) {

        showMessage(
            "Please enter the name of every team member."
        );

        return false;

    }

    return true;

}


// ==========================================
// SUBMIT TEAM REGISTRATION
// ==========================================

registrationForm.addEventListener("submit", async event => {

    event.preventDefault();

    hideMessage();

    if (!validateRegistration()) {

        return;

    }

    const payload = {

        competition_id: Number(competitionSelect.value),

        team_name: teamNameInput.value.trim(),

        members: getMembers()

    };

    try {

        submitBtn.disabled = true;

        submitBtn.innerHTML = `
            <span class="spinner-border spinner-border-sm me-2"></span>
            Registering Team...
        `;

        const response = await fetch(`${API_URL}/teams`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(payload)

        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.success === false) {

            throw new Error(
                data.message || "Team registration failed."
            );

        }

        // Get team information from backend response

        const team = data.team || data.data || data;

        const teamCode = team.team_code || data.team_code;

        if (!teamCode) {

            throw new Error(
                "Registration response received, but the Team Code was not found. Please contact the administrator before registering again."
            );

        }

        // Display success

        generatedTeamCode.textContent = teamCode;

        registrationForm.classList.add("d-none");

        successSection.classList.remove("d-none");

        successSection.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (error) {

        console.error("Team Registration Error:", error);

        showMessage(error.message, "danger");

    } finally {

        submitBtn.disabled = false;

        submitBtn.textContent = "Register Team";

    }

});


// ==========================================
// COPY TEAM CODE
// ==========================================

copyTeamCodeBtn.addEventListener("click", async () => {

    const code = generatedTeamCode.textContent.trim();

    try {

        await navigator.clipboard.writeText(code);

        copyTeamCodeBtn.textContent = "Copied Successfully!";

        setTimeout(() => {

            copyTeamCodeBtn.textContent = "Copy Team Code";

        }, 2000);

    } catch (error) {

        console.error("Copy Error:", error);

        showMessage(
            "Unable to copy automatically. Please select and copy your Team Code.",
            "warning"
        );

    }

});


// ==========================================
// REGISTER ANOTHER TEAM
// ==========================================

registerAnotherBtn.addEventListener("click", () => {

    registrationForm.reset();

    // Keep the default two member cards

    membersContainer.innerHTML = "";

    membersContainer.appendChild(createMemberCard(1));

    membersContainer.appendChild(createMemberCard(2));

    updateMemberCount();

    successSection.classList.add("d-none");

    registrationForm.classList.remove("d-none");

    generatedTeamCode.textContent = "---";

    copyTeamCodeBtn.textContent = "Copy Team Code";

    hideMessage();

    registrationForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});


// ==========================================
// INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    updateMemberCount();

    loadCompetitions();

});