// Session server
// Logs users in by giving their browser a token in a cookie
// Pages that need a logged in user use middleware to check the token
// Use it like this: node server.js

const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const path = require("path");

const config = require("./config");

const register = require("./pages/register");
const login = require("./pages/login");
const logout = require("./pages/logout");
const members = require("./pages/members");

const app = express();

// Pages are made from the templates in the views folder
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Read the contents of forms into req.body
app.use(express.urlencoded({ extended: false }));

// Read the cookies that the browser sends into req.cookies
app.use(cookieParser());

// Each part of the site is handled by its own router
app.use("/register", register);
app.use("/login", login);
app.use("/logout", logout);
app.use("/members", members);

async function start() {
    if (!config.databaseUrl) {
        console.log("Set DATABASE_URL to the address of your database before starting the server");
        process.exit(1);
    }

    if (!process.env.ACTIVE_TOKEN_SECRET) {
        console.log("Set ACTIVE_TOKEN_SECRET to a secret value before starting the server");
        process.exit(1);
    }

    await mongoose.connect(config.databaseUrl);
    console.log("Database connected");

    app.listen(config.port);
    console.log(`Server listening on port ${config.port}`);
}

start();
