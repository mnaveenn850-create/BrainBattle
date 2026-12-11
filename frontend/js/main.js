// ==================================
// BRAIN BATTLE - MAIN JAVASCRIPT
// ==================================

// Automatically update copyright year
document.addEventListener("DOMContentLoaded", function () {

    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    console.log("BRAIN BATTLE Home Page Loaded Successfully!");

});