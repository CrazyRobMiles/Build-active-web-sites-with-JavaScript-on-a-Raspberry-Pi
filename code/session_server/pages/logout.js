// The logout page - removes the token from the browser

const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
    res.clearCookie("token");
    res.redirect("/login");
});

module.exports = router;
