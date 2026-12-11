// =====================================
// BRAIN BATTLE - ADMIN DASHBOARD
// =====================================

// DEPLOYED BACKEND API
const DASHBOARD_API_URL =
    "https://brainbattle-i8m8.onrender.com/api";


// =====================================
// ADMIN AUTHENTICATION
// =====================================

const adminToken =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken");

const adminData =
    localStorage.getItem("adminData") ||
    sessionStorage.getItem("adminData");

if (!adminToken || !adminData) {

    window.location.replace("../login.html");

}


// =====================================
// DISPLAY ADMIN NAME
// =====================================

try {

    const admin = JSON.parse(adminData);

    const adminName = document.getElementById("adminName");

    if (adminName && admin.username) {

        adminName.textContent = admin.username;

    }

} catch (error) {

    console.error("Admin data error:", error);

    window.location.replace("../login.html");

}


// =====================================
// API REQUEST
// =====================================

async function dashboardApiRequest(endpoint) {

    const response = await fetch(
        `${DASHBOARD_API_URL}${endpoint}`,
        {
            method: "GET",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${adminToken}`
            }
        }
    );

    const result = await response.json();

    if (!response.ok) {

        throw new Error(
            result.message || "Request failed."
        );

    }

    return result;

}


// =====================================
// EXTRACT ARRAY
// =====================================

function dashboardExtractArray(result, property) {

    if (Array.isArray(result)) {

        return result;

    }

    if (Array.isArray(result[property])) {

        return result[property];

    }

    if (Array.isArray(result.data)) {

        return result.data;

    }

    return [];

}


// =====================================
// LOAD DASHBOARD STATISTICS
// =====================================

async function loadDashboardStatistics() {

    // Run only on the dashboard page.

    const totalCompetitionsElement =
        document.getElementById("totalCompetitions");

    const totalTeamsElement =
        document.getElementById("totalTeams");

    const activeCompetitionsElement =
        document.getElementById("activeCompetitions");

    if (
        !totalCompetitionsElement ||
        !totalTeamsElement ||
        !activeCompetitionsElement
    ) {

        return;

    }


    try {

        // Load competitions.

        const competitionResult =
            await dashboardApiRequest("/competitions");

        const competitions =
            dashboardExtractArray(
                competitionResult,
                "competitions"
            );


        // Total competitions.

        totalCompetitionsElement.textContent =
            competitions.length;


        // Active competitions.

        const activeCount = competitions.filter(item =>

            String(item.status).toLowerCase() === "active"

        ).length;

        activeCompetitionsElement.textContent =
            activeCount;


        // Load teams.

        let totalTeamCount = 0;

        for (const competition of competitions) {

            const teamResult = await dashboardApiRequest(
                `/teams?competition_id=${competition.competition_id}`
            );

            const teams = dashboardExtractArray(
                teamResult,
                "teams"
            );

            totalTeamCount += teams.length;

        }


        // Display registered teams.

        totalTeamsElement.textContent =
            totalTeamCount;


        console.log(
            "Dashboard statistics loaded successfully."
        );


    } catch (error) {

        console.error(
            "Dashboard Statistics Error:",
            error
        );

    }

}


// =====================================
// MOBILE SIDEBAR TOGGLE
// =====================================

const menuToggle =
    document.getElementById("sidebarToggle");

const sidebar =
    document.querySelector(".admin-sidebar");

if (menuToggle && sidebar) {

    menuToggle.addEventListener("click", function () {

        sidebar.classList.toggle("show");

    });

}


// =====================================
// ADMIN LOGOUT
// =====================================

const logoutButton =
    document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", function (event) {

        event.preventDefault();

        if (!confirm("Are you sure you want to logout?")) {

            return;

        }

        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");

        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminData");

        window.location.replace("../login.html");

    });

}


// =====================================
// INITIAL LOAD
// =====================================

loadDashboardStatistics();


// =====================================
// END
// =====================================