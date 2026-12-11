const bcrypt = require("bcryptjs");
const readline = require("readline");
const db = require("./config/db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
}

async function createAdmin() {

    try {
        console.log("\n===== BRAIN BATTLE ADMIN CREATION =====\n");

        const username = (await ask("Enter admin username: ")).trim();
        const email = (await ask("Enter admin email: ")).trim();
        const password = await ask("Enter admin password: ");

        if (!username || !email || !password) {
            console.log("\nAll fields are required.");
            return;
        }

        if (password.length < 8) {
            console.log("\nPassword must contain at least 8 characters.");
            return;
        }

        // Check whether username or email already exists
        const [existingAdmins] = await db.query(
            "SELECT admin_id FROM admins WHERE username = ? OR email = ?",
            [username, email]
        );

        if (existingAdmins.length > 0) {
            console.log("\nUsername or email already exists.");
            return;
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Insert administrator into MySQL
        await db.query(
            `INSERT INTO admins (username, email, password_hash)
             VALUES (?, ?, ?)`,
            [username, email, passwordHash]
        );

        console.log("\nAdmin account created successfully!");
        console.log("Username:", username);
        console.log("Email:", email);

    } catch (error) {

        console.error("\nAdmin creation failed:", error.message);

    } finally {

        rl.close();
        await db.end();

    }
}

createAdmin();