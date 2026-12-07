// Simple session
// Logs in a fixed user by giving their browser a token in a cookie,
// and shows whether the token is valid on the manage page
// It doesn't use a database, so it doesn't need DATABASE_URL
// Use it like this: node server.js

const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

const login = require("./pages/login");
const manage = require("./pages/manage");

const port = 3000;

const app = express();

// Pages are made from the templates in the views folder
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Read the contents of forms into req.body
app.use(express.urlencoded({ extended: false }));

// Read the cookies that the browser sends into req.cookies
app.use(cookieParser());

// Each part of the site is handled by its own router
app.use("/login", login);
app.use("/manage", manage);

app.listen(port);
console.log(`Server listening on port ${port}`);
console.log(`Log in at http://localhost:${port}/login`);
