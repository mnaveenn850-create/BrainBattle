// =====================================
// BRAIN BATTLE - ADMIN LOGIN
// Backend Authentication
// =====================================

const API_URL = "http://localhost:5000/api/auth/login";

const loginForm = document.getElementById("adminLoginForm");

const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");

const togglePassword = document.getElementById("togglePassword");

const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

const rememberMe = document.getElementById("rememberMe");


// =====================================
// SHOW / HIDE PASSWORD
// =====================================

togglePassword.addEventListener("click", function () {

    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    togglePassword.innerHTML = isPassword
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';

    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password"
    );

});


// =====================================
// DISPLAY MESSAGE
// =====================================

function showMessage(message, type) {

    loginMessage.textContent = message;

    loginMessage.className = "login-message " + type;

}


// =====================================
// ADMIN LOGIN
// =====================================

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    loginMessage.className = "login-message";
    loginMessage.textContent = "";

    if (!username || !password) {

        showMessage(
            "Please enter your username and password.",
            "error"
        );

        return;

    }

    // Disable button while logging in
    loginButton.disabled = true;

    loginButton.innerHTML = `
        <span>Signing In...</span>
        <i class="bi bi-arrow-repeat"></i>
    `;

    try {

        // Send credentials to backend
        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                username: username,
                password: password
            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            showMessage(
                data.message || "Login failed. Please try again.",
                "error"
            );

            return;

        }

        // Store token based on Remember Me selection
        if (rememberMe.checked) {

            localStorage.setItem("adminToken", data.token);

            localStorage.setItem(
                "adminData",
                JSON.stringify(data.admin)
            );

        } else {

            sessionStorage.setItem("adminToken", data.token);

            sessionStorage.setItem(
                "adminData",
                JSON.stringify(data.admin)
            );

        }

        showMessage(
            "Login successful! Redirecting...",
            "success"
        );

        // Redirect to admin dashboard
        setTimeout(() => {

            window.location.href = "admin/dashboard.html";

        }, 1000);

    } catch (error) {

        console.error("Login Error:", error);

        showMessage(
            "Unable to connect to the server. Please check your backend.",
            "error"
        );

    } finally {

        loginButton.disabled = false;

        loginButton.innerHTML = `
            <span>Sign In</span>
            <i class="bi bi-arrow-right"></i>
        `;

    }

});