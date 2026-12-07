// Password server
// Registers users and checks their logins
// The passwords are stored as bcrypt hashes, so nobody can read them
// Use it like this: node server.js

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const config = require("./config");

const register = require("./pages/register");
const login = require("./pages/login");

const app = express();

// Pages are made from the templates in the views folder
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Read the contents of forms into req.body
app.use(express.urlencoded({ extended: false }));

// Each part of the site is handled by its own router
app.use("/register", register);
app.use("/login", login);

async function start() {
    if (!config.databaseUrl) {
        console.log("Set DATABASE_URL to the address of your database before starting the server");
        process.exit(1);
    }

    await mongoose.connect(config.databaseUrl);
    console.log("Database connected");

    app.listen(config.port);
    console.log(`Server listening on port ${config.port}`);
}

start();
