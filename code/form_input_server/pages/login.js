// The login page - sends the form, and receives what the user typed into it

const express = require("express");

const router = express.Router();

// Send the login page
router.get("/", (req, res) => {
    res.render("login");
});

// The form on the login page sends its contents here
router.post("/", (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;

    console.log(`Username: ${usernameInput}`);
    console.log(`Password: ${passwordInput}`);

    res.send("Thank you. Look at the server console to see what you typed.");
});

module.exports = router;
