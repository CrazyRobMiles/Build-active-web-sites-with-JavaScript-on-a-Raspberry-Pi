// The members page - only users who have logged in can see it

const express = require("express");
const authenticateToken = require("../behaviours/authenticateToken");

const router = express.Router();

// authenticateToken runs first, and only lets the request through if the user has logged in
router.get("/", authenticateToken, (req, res) => {
    res.render("members", { username: res.user.username });
});

module.exports = router;
