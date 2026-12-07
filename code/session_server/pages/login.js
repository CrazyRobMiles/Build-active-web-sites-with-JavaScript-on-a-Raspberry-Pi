// The login page - checks a username and password, and gives the browser a token

const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const config = require("../config");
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

    // Make a token that holds the id of the user, signed with the secret
    const accessToken = jwt.sign(
        { id: user.id },
        process.env.ACTIVE_TOKEN_SECRET,
        { algorithm: "HS256", expiresIn: config.tokenExpirySeconds }
    );

    // Send the token to the browser in a cookie, and go to the members page
    res.cookie("token", accessToken, { maxAge: config.tokenExpirySeconds * 1000, httpOnly: true });
    console.log(`${usernameInput} logged in`);
    res.redirect("/members");
});

module.exports = router;
