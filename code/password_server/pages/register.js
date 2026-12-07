// The register page - makes a new user

const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../schemas/user");

const router = express.Router();

// The number of rounds bcrypt uses to make a hash
// Each extra round doubles the time it takes
const saltRounds = 10;

// Send the register page
router.get("/", (req, res) => {
    res.render("register", { message: "" });
});

// The form on the register page sends its contents here
router.post("/", async (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;

    // Check that the form has been filled in
    if (!usernameInput || !passwordInput) {
        res.render("register", { message: "Please enter a username and a password." });
        return;
    }

    // Check that nobody else is using the username
    const existingUser = await User.findOne({ username: usernameInput });

    if (existingUser) {
        res.render("register", { message: "That username is already taken. Please choose another." });
        return;
    }

    // Make a hash of the password, and store it instead of the password
    const newPasswordHash = await bcrypt.hash(passwordInput, saltRounds);
    await User.create({ username: usernameInput, passwordHash: newPasswordHash });
    console.log(`Registered ${usernameInput}`);

    res.render("login", { message: "You are registered. Now you can log in." });
});

module.exports = router;
