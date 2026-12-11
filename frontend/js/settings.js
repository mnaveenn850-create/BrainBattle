// ==========================================
// BRAIN BATTLE - ADMIN ACCOUNT SETTINGS
// ==========================================

const SETTINGS_API_URL =
    "https://brainbattle-i8m8.onrender.com/api";


// ==========================================
// HTML ELEMENTS
// ==========================================

const settingsForm = document.getElementById("settingsForm");

const currentUsernameInput =
    document.getElementById("currentUsername");

const newUsernameInput =
    document.getElementById("newUsername");

const currentPasswordInput =
    document.getElementById("currentPassword");

const newPasswordInput =
    document.getElementById("newPassword");

const confirmPasswordInput =
    document.getElementById("confirmPassword");

const settingsMessage =
    document.getElementById("settingsMessage");

const updateCredentialsButton =
    document.getElementById("updateCredentialsButton");

const resetSettingsButton =
    document.getElementById("resetSettingsButton");


// ==========================================
// ADMIN SESSION
// ==========================================

const SETTINGS_TOKEN_STORAGE =
    localStorage.getItem("adminToken")
        ? localStorage
        : sessionStorage;

let SETTINGS_ADMIN_TOKEN =
    SETTINGS_TOKEN_STORAGE.getItem("adminToken");

let SETTINGS_ADMIN_DATA = {};

try {

    SETTINGS_ADMIN_DATA = JSON.parse(
        SETTINGS_TOKEN_STORAGE.getItem("adminData") || "{}"
    );

} catch (error) {

    console.error("Admin data error:", error);

}


// ==========================================
// CHECK LOGIN
// ==========================================

if (!SETTINGS_ADMIN_TOKEN) {

    window.location.replace("../login.html");

}


// ==========================================
// DISPLAY ADMIN INFORMATION
// ==========================================

const SETTINGS_LOGGED_IN_USERNAME =
    SETTINGS_ADMIN_DATA.username || "";

currentUsernameInput.value =
    SETTINGS_LOGGED_IN_USERNAME;

newUsernameInput.value =
    SETTINGS_LOGGED_IN_USERNAME;

const settingsAdminName =
    document.getElementById("adminName");

if (settingsAdminName) {

    settingsAdminName.textContent =
        SETTINGS_LOGGED_IN_USERNAME || "Administrator";

}


// ==========================================
// DISPLAY MESSAGE
// ==========================================

function showSettingsMessage(message, type) {

    settingsMessage.textContent = message;

    settingsMessage.className =
        "settings-message " + type;

}


// ==========================================
// CLEAR MESSAGE
// ==========================================

function clearSettingsMessage() {

    settingsMessage.textContent = "";

    settingsMessage.className = "settings-message";

}


// ==========================================
// PASSWORD VISIBILITY
// ==========================================

document.querySelectorAll(".password-toggle").forEach(button => {

    button.addEventListener("click", function () {

        const targetId = this.dataset.target;

        const passwordInput =
            document.getElementById(targetId);

        if (!passwordInput) return;

        const showPassword =
            passwordInput.type === "password";

        passwordInput.type =
            showPassword ? "text" : "password";

        this.innerHTML = showPassword
            ? '<i class="bi bi-eye-slash"></i>'
            : '<i class="bi bi-eye"></i>';

    });

});


// ==========================================
// UPDATE ADMIN CREDENTIALS
// ==========================================

settingsForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    clearSettingsMessage();

    const currentPassword =
        currentPasswordInput.value;

    const newUsername =
        newUsernameInput.value.trim();

    const newPassword =
        newPasswordInput.value;

    const confirmPassword =
        confirmPasswordInput.value;


    // Username validation

    if (newUsername.length < 3 || newUsername.length > 50) {

        showSettingsMessage(
            "Username must contain 3 to 50 characters.",
            "error"
        );

        return;

    }


    // Current password validation

    if (!currentPassword) {

        showSettingsMessage(
            "Please enter your current password.",
            "error"
        );

        return;

    }


    // New password validation

    if (newPassword.length < 8) {

        showSettingsMessage(
            "New password must contain at least 8 characters.",
            "error"
        );

        return;

    }


    // Confirm password validation

    if (newPassword !== confirmPassword) {

        showSettingsMessage(
            "New password and confirmation password do not match.",
            "error"
        );

        return;

    }


    updateCredentialsButton.disabled = true;

    updateCredentialsButton.innerHTML =
        '<span>Updating...</span>';


    try {

        const response = await fetch(
            `${SETTINGS_API_URL}/auth/update-credentials`,
            {

                method: "PUT",

                headers: {

                    "Content-Type": "application/json",

                    "Authorization":
                        `Bearer ${SETTINGS_ADMIN_TOKEN}`

                },

                body: JSON.stringify({

                    currentPassword,

                    newUsername,

                    newPassword

                })

            }
        );


        const data = await response.json();


        if (!response.ok || !data.success) {

            showSettingsMessage(
                data.message || "Unable to update account.",
                "error"
            );

            return;

        }


        // Save refreshed authentication token

        if (data.token) {

            SETTINGS_ADMIN_TOKEN = data.token;

            SETTINGS_TOKEN_STORAGE.setItem(
                "adminToken",
                data.token
            );

        }


        // Save updated admin information

        if (data.admin) {

            SETTINGS_ADMIN_DATA = data.admin;

            SETTINGS_TOKEN_STORAGE.setItem(
                "adminData",
                JSON.stringify(data.admin)
            );

        }


        // Update username display

        if (data.admin && data.admin.username) {

            currentUsernameInput.value =
                data.admin.username;

            newUsernameInput.value =
                data.admin.username;

            if (settingsAdminName) {

                settingsAdminName.textContent =
                    data.admin.username;

            }

        }


        // Clear password fields

        currentPasswordInput.value = "";

        newPasswordInput.value = "";

        confirmPasswordInput.value = "";


        showSettingsMessage(
            "Admin account updated successfully!",
            "success"
        );


    } catch (error) {

        console.error(
            "Settings Update Error:",
            error
        );

        showSettingsMessage(
            "Unable to connect to the server. Please check your backend.",
            "error"
        );

    } finally {

        updateCredentialsButton.disabled = false;

        updateCredentialsButton.innerHTML =
            '<i class="bi bi-check-circle"></i> Update Account';

    }

});


// ==========================================
// RESET FORM
// ==========================================

resetSettingsButton.addEventListener("click", function () {

    settingsForm.reset();

    currentUsernameInput.value =
        SETTINGS_ADMIN_DATA.username || "";

    newUsernameInput.value =
        SETTINGS_ADMIN_DATA.username || "";

    clearSettingsMessage();

});


// ==========================================
// CLEAR MESSAGE WHEN TYPING
// ==========================================

settingsForm.addEventListener("input", function () {

    clearSettingsMessage();

});


// ==========================================
// END
// ==========================================