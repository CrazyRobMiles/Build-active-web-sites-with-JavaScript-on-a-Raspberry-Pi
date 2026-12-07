// Token demo
// Makes a token, looks inside it, and then checks some good and bad tokens
// It uses fixed strings, so it doesn't need a database or any environment variables
// Use it like this: node token_demo.js

const jwt = require("jsonwebtoken");

// A real server keeps its secret in an environment variable, never in the code
const secret = "custard-cream-secret";

// Check a token and print what happened
function checkToken(description, token) {
    try {
        const payload = jwt.verify(token, secret);
        console.log(`${description}: accepted for user ${payload.id}`);
    } catch (err) {
        console.log(`${description}: rejected - ${err.message}`);
    }
}

// Make a token for user rob that lasts for an hour
const token = jwt.sign({ id: "rob" }, secret, { algorithm: "HS256", expiresIn: 60 * 60 });
console.log(`Token: ${token}`);

// Split the token into its three parts, and turn the payload back into text
const parts = token.split(".");
const payloadText = Buffer.from(parts[1], "base64url").toString();
console.log(`Payload: ${payloadText}`);

// The token that the server made
checkToken("Good token", token);

// Someone changes the payload so that it says sam instead of rob
const samPayload = Buffer.from(payloadText.replace("rob", "sam")).toString("base64url");
const changedToken = `${parts[0]}.${samPayload}.${parts[2]}`;
checkToken("Changed token", changedToken);

// Someone makes their own token, but they don't know the secret
const forgedToken = jwt.sign({ id: "sam" }, "a-guessed-secret", { algorithm: "HS256", expiresIn: 60 * 60 });
checkToken("Forged token", forgedToken);

// A token that expired ten seconds ago
const nowSeconds = Math.round(Date.now() / 1000);
const expiredToken = jwt.sign({ id: "rob", exp: nowSeconds - 10 }, secret, { algorithm: "HS256" });
checkToken("Expired token", expiredToken);
