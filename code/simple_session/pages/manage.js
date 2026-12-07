// The manage page - checks the token that the browser sent, and reports what it found

const express = require("express");
const jwt = require("jsonwebtoken");

// The secret used to check tokens - it must be the same as the one in login.js
// A real server keeps its secret in an environment variable, never in the code
const tokenSecret = "custard-cream-secret";

const router = express.Router();

router.get("/", (req, res) => {
    console.log("Manage: received a request");

    const token = req.cookies.token;

    // Check that the browser sent a token
    if (!token) {
        console.log("Manage: there is no token cookie, so the user hasn't logged in");
        res.render("manage", { report: "The browser didn't send a token. You haven't logged in, or the token has expired and the browser has thrown it away." });
        return;
    }

    console.log(`Manage: received the token ${token}`);

    // Check that the token was made by this server, and hasn't expired
    let payload;

    try {
        payload = jwt.verify(token, tokenSecret);
    } catch (err) {
        console.log(`Manage: the token is not valid - ${err.message}`);
        res.render("manage", { report: `The token is not valid: ${err.message}.` });
        return;
    }

    // Work out how long the token has left
    const nowSeconds = Math.round(Date.now() / 1000);
    const secondsLeft = payload.exp - nowSeconds;

    console.log(`Manage: the token is valid for ${payload.id}, and expires in ${secondsLeft} seconds`);
    res.render("manage", { report: `The token is valid for ${payload.id}. It expires in ${secondsLeft} seconds.` });
});

module.exports = router;
