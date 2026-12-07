// The login page - checks the username and password, and gives the browser a token

const express = require("express");
const jwt = require("jsonwebtoken");

// The only user that the demo knows about
// A real server finds the user in the database, and stores a hash of the password
const demoUser = { id: "demo-user-1", username: "rob", password: "custardcream" };

// The secret used to sign tokens - it must be the same as the one in manage.js
// A real server keeps its secret in an environment variable, never in the code
const tokenSecret = "custard-cream-secret";

// How long a token lasts - short, so that you can watch it expire
const tokenExpirySeconds = 60;

const router = express.Router();

// Send the login page
router.get("/", (req, res) => {
    console.log("Login: sending the login page");
    res.render("login", { message: "" });
});

// The form on the login page sends its contents here
router.post("/", (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;
    console.log(`Login: received a login for ${usernameInput}`);

    // Check that the form has been filled in
    if (!usernameInput || !passwordInput) {
        console.log("Login: failed - the form wasn't filled in");
        res.render("login", { message: "Please enter a username and a password." });
        return;
    }

    // Find the user - a real server would look in the database
    const user = demoUser;

    if (usernameInput !== user.username) {
        console.log(`Login: failed - there is no user called ${usernameInput}`);
        res.render("login", { message: "Wrong username or password." });
        return;
    }

    console.log("Login: found the user");

    // Check the password - a real server would use bcrypt.compare with the stored hash
    if (passwordInput !== user.password) {
        console.log(`Login: failed - wrong password for ${usernameInput}`);
        res.render("login", { message: "Wrong username or password." });
        return;
    }

    console.log("Login: the password is correct");

    // Make a token that holds the id of the user, signed with the secret
    const accessToken = jwt.sign(
        { id: user.id },
        tokenSecret,
        { algorithm: "HS256", expiresIn: tokenExpirySeconds }
    );

    console.log(`Login: made a token for ${user.id}, lasting ${tokenExpirySeconds} seconds`);
    console.log(`Login: ${accessToken}`);

    // Send the token to the browser in a cookie, and go to the manage page
    res.cookie("token", accessToken, { maxAge: tokenExpirySeconds * 1000, httpOnly: true });
    console.log("Login: sent the token in a cookie, and sent the browser to the manage page");
    res.redirect("/manage");
});

module.exports = router;
