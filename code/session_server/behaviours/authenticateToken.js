// Middleware that checks the token in a request
// If the token is good, it puts the user in res.user and lets the request through
// Otherwise it sends the browser to the login page

const jwt = require("jsonwebtoken");
const User = require("../schemas/user");

async function authenticateToken(req, res, next) {
    const token = req.cookies.token;

    // Check that the browser sent a token
    if (!token) {
        res.redirect("/login");
        return;
    }

    // Check that the token was made by this server, and hasn't expired
    let payload;

    try {
        payload = jwt.verify(token, process.env.ACTIVE_TOKEN_SECRET);
    } catch (err) {
        console.log(`Token rejected: ${err.message}`);
        res.redirect("/login");
        return;
    }

    // Check that the user in the token still exists
    const user = await User.findOne({ _id: payload.id });

    if (!user) {
        res.redirect("/login");
        return;
    }

    // Let the request through to the route
    res.user = user;
    next();
}

module.exports = authenticateToken;
