// Form input server
// Shows a login page, and prints what the user typed into the form on the server console
// Use it like this: node server.js

const express = require("express");
const path = require("path");

const port = 3000;

const app = express();

// Pages are made from the templates in the views folder
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// The browser sends the contents of a form as text that looks like this:
// username=rob&password=secret
// This middleware reads that text and puts the values into req.body
app.use(express.urlencoded({ extended: false }));

// Send the login page
app.get("/", (req, res) => {
    res.render("login");
});

// The form on the login page sends its contents here
app.post("/login", (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;

    console.log(`Username: ${usernameInput}`);
    console.log(`Password: ${passwordInput}`);

    res.send("Thank you. Look at the server console to see what you typed.");
});

app.listen(port);
console.log(`Server listening on port ${port}`);
