// The login page - checks a username and password

const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../schemas/user");

const router = express.Router();

// Send the login page
router.get("/", (req, res) => {
    res.render("login", { message: "" });
});

// The form on the login page sends its contents here
router.post("/", async (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;

    // Check that the form has been filled in
    if (!usernameInput || !passwordInput) {
        res.render("login", { message: "Please enter a username and a password." });
        return;
    }

    // Find the user
    const user = await User.findOne({ username: usernameInput });

    if (!user) {
        console.log(`Login failed: there is no user called ${usernameInput}`);
        res.render("login", { message: "Wrong username or password." });
        return;
    }

    // Check the password against the hash stored for the user
    const passwordMatches = await bcrypt.compare(passwordInput, user.passwordHash);

    if (!passwordMatches) {
        console.log(`Login failed: wrong password for ${usernameInput}`);
        res.render("login", { message: "Wrong username or password." });
        return;
    }

    console.log(`${usernameInput} logged in`);
    res.render("welcome", { username: user.username });
});

module.exports = router;
