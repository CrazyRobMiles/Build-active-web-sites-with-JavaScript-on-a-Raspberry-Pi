# Remember who has logged in

The [password server](/doc/11%20Store%20passwords%20safely.md) checks a username and password, and shows a welcome page if they're right. But as soon as you go to another page, the server has forgotten who you are. In this howto we'll find out how a server can remember who has logged in, using a **token**. We'll start with a tiny server that doesn't use a database, so that you can watch every step of the process on the console. At the end we'll look at a full session server, which is a stepping stone to the way the Custard Cream Server only lets the people (and cameras) you trust manage and upload pictures.

## Why we need a token

Each time a browser asks for a page, it sends a request, and the server sends back a response. Then the server forgets all about it. The next request from the same browser arrives just like a request from anybody else. There's nothing in it that tells the server "this is the person who logged in a minute ago".

We could ask for the username and password on every page, but nobody would use a site like that. Instead, when someone logs in, the server gives their browser a **token**. A token is a piece of text that says "this is user rob". The browser sends the token back with every request, and the server reads it to find out who is asking. Logging in once and then being remembered by a server is called a **session**.

There's an obvious problem with this. If the token just said "this is user rob", anybody could type that into a request and pretend to be rob. So the server **signs** the token. The signature is made from the contents of the token and a **secret**, which only the server knows. When a token comes back, the server checks the signature. If someone has changed the token, or made up one of their own, the signature won't match, because they don't know the secret.

The tokens we'll use are called **JSON Web Tokens**, or **JWT** for short (some people say "jot"). They're used by lots of sites, including the Custard Cream Server, and there is a library called **jsonwebtoken** that makes and checks them.

## The application

The finished application is in the **code/simple_session** folder. It has a login page, and a manage page that checks the token sent by the browser and tells you whether it is valid:

```
simple_session
├── server.js            sets up the server
├── token_demo.js        a demo that makes and checks tokens
├── pages
│   ├── login.js         the router for the login page, which makes tokens
│   └── manage.js        the router for the manage page, which checks tokens
└── views
    ├── partials
    │   └── head.ejs     the part of the page head that every page shares
    ├── login.ejs        the template for the login page
    └── manage.ejs       the template for the manage page
```

Install the libraries it needs:

```bash
cd code/simple_session
npm install
```

As well as **express** and **ejs**, this installs two new libraries. **jsonwebtoken** makes and checks tokens, and **cookie-parser** reads cookies, which we'll look at below. To use them in your own projects, install them with `npm install jsonwebtoken cookie-parser`. The server doesn't use the database, so it doesn't need **mongoose**, and you don't need to set **DATABASE_URL** to run it.

### The settings

To keep the demo as simple as possible, its settings are constants at the top of the files that use them. **server.js** has the port number. The login router in **pages/login.js** starts like this:

```javascript
// The only user that the demo knows about
// A real server finds the user in the database, and stores a hash of the password
const demoUser = { id: "demo-user-1", username: "rob", password: "custardcream" };

// The secret used to sign tokens - it must be the same as the one in manage.js
// A real server keeps its secret in an environment variable, never in the code
const tokenSecret = "custard-cream-secret";

// How long a token lasts - short, so that you can watch it expire
const tokenExpirySeconds = 60;
```

The demo knows about just one user, **rob**, whose password is **custardcream**. The secret that the server uses to sign its tokens is here too, and the manage router in **pages/manage.js** has a copy of it, because a token must be checked with the same secret that signed it. **A real server must never do this.** It keeps its users in the database, stores a hash of each password instead of the password, and keeps its secret out of the code altogether. We'll see how the session server does all of these things at the end of this howto. Tokens in this demo only last for a minute, so that you can watch one expire.

## Try it out

Before we look at the server, the **token_demo.js** program shows the whole process from start to finish. It makes a token, looks inside it, and then checks a good token and three bad ones:

```javascript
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
```

Run the program in the **simple_session** folder:

```bash
node token_demo.js
```

You'll see something like this:

```
Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InJvYiIsImlhdCI6MTc5NjU2ODg0OSwiZXhwIjoxNzk2NTcyNDQ5fQ.kyAN2M_HDRsZkljSnlpYA4rCrHzDuzcykfkA-cgVMxQ
Payload: {"id":"rob","iat":1796568849,"exp":1796572449}
Good token: accepted for user rob
Changed token: rejected - invalid signature
Forged token: rejected - invalid signature
Expired token: rejected - jwt expired
```

The program uses the two functions that the server uses:

* `jwt.sign` makes a token holding the payload `{ id: "rob" }`, signed with the secret, which lasts for an hour.
* `jwt.verify` checks a token using the same secret. If the token is good, it gives back the payload. If not, it throws an error, so the `checkToken` function calls it inside a `try`, and prints the error message if the token is rejected.

Then it tries four tokens:

1. **The good token** is accepted, and `jwt.verify` gives back the payload, so the program knows that the token belongs to rob.
2. **The changed token** has had its payload changed to say **sam** instead of **rob**. The payload is easy to change, because it's just text written in Base64. But the signature was made from the old payload, so it no longer matches, and the token is rejected.
3. **The forged token** was made by someone who doesn't know the secret, and guessed a different one. Its signature doesn't match the one that the real secret makes, so it's rejected.
4. **The expired token** has a good signature, but its **exp** time has passed, so it's rejected too.

The server does exactly the same things as this program. The login router calls `jwt.sign` to make a token, and the manage router calls `jwt.verify` to check it.

## How the token is made

The token is made by the login router, in **pages/login.js**:

```javascript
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
```

This works in the same way as the login router in the password server. The only difference in the checks is that this one compares the username and password with `demoUser`, instead of looking in the database and using `bcrypt.compare`. Each step prints a message on the console, so that you can follow what's happening. When the password is correct, the router makes a token with `jwt.sign`, which is given three things:

1. The information to put in the token, which is called the **payload**. Here it is the id of the user. That's all the server needs, because it can use the id to find everything else about the user.
2. The secret to sign the token with.
3. Some settings. **HS256** is the way that the signature is calculated, and `expiresIn` says how many seconds the token will last. We'll come back to that later.

A token looks like this:

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImRlbW8tdXNlci0xIiwiaWF0IjoxNzk2NTcyMDU4LCJleHAiOjE3OTY1NzIxMTh9.9JD93EhlG4hAUZaTF1__mojiq_r890D-3Hzx1Hbp_OQ
```

It looks like nonsense, but it isn't encrypted. It's three pieces of text separated by dots. The first piece says how the token was signed, and the last piece is the signature. The middle piece is the payload, written in a code called **Base64**, which anyone can turn back into text, as the token demo did:

```
{"id":"demo-user-1","iat":1796572058,"exp":1796572118}
```

As well as the id, `jwt.sign` has added **iat** ("issued at"), which is when the token was made, and **exp**, which is when it expires. Both are counted in seconds since the start of 1970, which is how computers often store times. This token expires 60 seconds after it was made.

Because anyone can read a token, **never put anything secret in one**, such as a password. The signature doesn't hide what's in the token. It just makes sure that nobody can change it.

## How the token is stored

The server sends the token to the browser in a **cookie**. A cookie is a small piece of information that a server asks a browser to keep. Once a browser has a cookie from a site, it sends the cookie back with every request it makes to that site, without being asked. That's exactly what we need for a token. The login router does this:

```javascript
    res.cookie("token", accessToken, { maxAge: tokenExpirySeconds * 1000, httpOnly: true });
```

`res.cookie` adds a cookie called **token** to the response, holding the token. The settings say how the browser should look after it:

* `maxAge` is how long the browser should keep the cookie, in **milliseconds** (thousandths of a second), so we multiply the number of seconds by 1000. The cookie lasts as long as the token.
* `httpOnly: true` means that the cookie is only sent to the server. JavaScript running in the page can't read it. If someone managed to get some of their own JavaScript into one of your pages, it couldn't steal the token.

Then `res.redirect` tells the browser to go to the manage page. The browser asks for **/manage**, and sends the new cookie with the request.

The browser sends cookies in the headers of the request. Express doesn't read them on its own, so **server.js** uses some more middleware:

```javascript
// Read the cookies that the browser sends into req.cookies
app.use(cookieParser());
```

`cookieParser` works like `express.urlencoded`. It reads the cookies from each request and puts them into an object called `req.cookies`, so the token is in `req.cookies.token`. Express can make cookies by itself with `res.cookie`, but it needs **cookie-parser** to read them when they come back.

## How the token is checked

This is the router for the manage page, in **pages/manage.js**:

```javascript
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
```

It checks the token in two steps, printing what it finds on the console, and shows the result on the page:

1. **Is there a token?** If the browser didn't send a **token** cookie, the user hasn't logged in.
2. **Is the token good?** `jwt.verify` checks the signature using the secret, and checks that the token hasn't expired. If all is well, it gives back the payload. If not, it doesn't give back a value. Instead it **throws an error**, which is why the call is inside a `try`. The `catch` part runs if the token is bad, and the message in the error says what was wrong, such as **invalid signature** or **jwt expired**.

If the token is good, the router knows that the request came from the user whose id is in the payload. It also works out how long the token has left, from the **exp** time in the payload and the time now.

## Run the server

Stop any other servers that are using port 3000, and start the demo:

```bash
npm start
```

You should see:

```
Server listening on port 3000
Log in at http://localhost:3000/login
```

Open **http://localhost:3000/manage** first. You haven't logged in yet, so the page tells you that the browser didn't send a token. Then open **http://localhost:3000/login**, and log in as **rob** with the password **custardcream**. You'll see the manage page, which tells you that the token is valid and how long it has left. The server console shows each step:

```
Login: received a login for rob
Login: found the user
Login: the password is correct
Login: made a token for demo-user-1, lasting 60 seconds
Login: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImRlbW8tdXNlci0xIiwiaWF0IjoxNzk2NTcyMDU4LCJleHAiOjE3OTY1NzIxMTh9.9JD93EhlG4hAUZaTF1__mojiq_r890D-3Hzx1Hbp_OQ
Login: sent the token in a cookie, and sent the browser to the manage page
Manage: received a request
Manage: received the token eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImRlbW8tdXNlci0xIiwiaWF0IjoxNzk2NTcyMDU4LCJleHAiOjE3OTY1NzIxMTh9.9JD93EhlG4hAUZaTF1__mojiq_r890D-3Hzx1Hbp_OQ
Manage: the token is valid for demo-user-1, and expires in 59 seconds
```

Notice that the token that arrives at the manage page is exactly the one that the login page made. The browser kept it in the cookie, and sent it back. Reload the manage page a few times, and watch the time left go down. Then try logging in with the wrong password, or with a different username. The page says "Wrong username or password" either way, but the console shows you which check failed.

### Look at the cookie

Log in again and open the developer tools with **F12**. In Chrome or Edge, select the **Application** tab, open **Cookies** on the left and select **http://localhost:3000**. In Firefox, select the **Storage** tab. You'll see the **token** cookie, with its value, the time it expires, and a tick to show that it is **HttpOnly**.

Double-click on the value, change one of the characters at the end, and press **Enter**. Then reload the manage page. It tells you that the token is not valid, because of an **invalid signature**. The token no longer matches its signature.

## Token expiry

A token doesn't last forever. When the login router makes it, `expiresIn` sets the **exp** time in the payload. After that, `jwt.verify` won't accept it, and the user has to log in again. The cookie's `maxAge` is the same length, so the browser throws the cookie away at the same time. Wait for a minute after logging in, and reload the manage page. It tells you that the browser didn't send a token, because the browser has thrown the cookie away.

Expiry matters because a token is as good as a password while it lasts. If someone copies a token from a browser, they can use it to get into the site until it expires. Deleting the cookie from your browser can't stop a copy of the token from working, so a short expiry time limits the damage that a stolen token can do. But if tokens expire too quickly, people get fed up with logging in. A minute is far too short for a real site, but the session server below uses an hour.

The Custard Cream Server gets the best of both by using **sliding expiry**. Each time it accepts a token, it looks at how long the token has left. If it is about to expire, the server makes a new token with a fresh expiry time and sends it to the browser in a new cookie. So someone who is using the site keeps being given new tokens and stays logged in, but if they stop using it, their token soon expires.

## Things worth noting

* **Keep the secret secret.** Anyone who knows it can make a token for any user. If you think someone has seen it, change it. Every token made with the old secret stops working, so everyone has to log in again, but that's a small price to pay.
* **Anyone can read a token.** The payload is only written in Base64, not encrypted. Put the id of the user in it and nothing else.
* **The token travels across the network**, in every request. Anyone who can watch your network can copy it, just like a password. That's another reason why a site on the internet must use **HTTPS**.

## Try it yourself

* Change `tokenExpirySeconds` in **pages/login.js** to 10, restart the server and log in. Keep reloading the manage page, and watch what happens when the token expires.
* Add a logout page at **/logout**. It only needs to call `res.clearCookie("token")` to tell the browser to delete the cookie, and then redirect to the login page.
* Add sliding expiry to the manage router. If the token has less than 30 seconds left, make a new one in the same way as the login router does, and send it with `res.cookie`. Then keep reloading the manage page, and you'll stay logged in.
* Change the secret in **pages/manage.js**, but not the one in **pages/login.js**, and restart the server. Log in, and see what the manage page says about the token. Then put the secrets back the same.

## The session server

The demo shows how tokens work, but it's not a real server. It has one user, its password and secret are in the code, and every page that needs a logged in user would have to check the token for itself. The **code/session_server** folder holds a server that fixes all of these things. It's a good starting point if you want to add logins to a site of your own, and it works in the same way as the Custard Cream Server, so it's a stepping stone to understanding how that works:

```
session_server
├── server.js                   sets up the server
├── config.js                   the settings for the server
├── schemas
│   └── user.js                 what we store about each user
├── behaviours
│   └── authenticateToken.js    the middleware that checks tokens
├── pages
│   ├── register.js             the router for the register page
│   ├── login.js                the router for the login page, which makes tokens
│   ├── logout.js               the router for logging out
│   └── members.js              the router for the members page
└── views
    ├── partials
    │   └── head.ejs            the part of the page head that every page shares
    ├── register.ejs            the template for the register page
    ├── login.ejs               the template for the login page
    └── members.ejs             the template for the members page
```

It's the password server with tokens added. The users are kept in the database, and their passwords are stored as bcrypt hashes. The login router is the one from the password server, with the lines that make the token and the cookie added on the end, just like the demo. There's also a logout page, which deletes the cookie.

### Keep the secret out of the code

The session server's secret isn't in **config.js**. It's in an environment variable called **ACTIVE_TOKEN_SECRET**, which is the name the Custard Cream Server uses. Like the connection string, the secret must never be stored in the code or in the project folder.

The secret should be long and random. The **openssl** program, which comes with Raspberry Pi OS, can make one:

```bash
openssl rand -hex 32
```

This makes 32 random bytes and prints them in hexadecimal, as 64 letters and numbers. Store them in **ACTIVE_TOKEN_SECRET** in the same way as you [stored the connection string](/doc/05%20Use%20Mongoose.md#store-the-connection-string). Open your **.bashrc** file:

```bash
nano ~/.bashrc
```

Add this line to the end of it, with the secret you just made in place of **paste-your-secret-here**:

```bash
export ACTIVE_TOKEN_SECRET="paste-your-secret-here"
```

Save the file, and run `source ~/.bashrc` to read it again. Don't forget the word `export`. The server also needs **DATABASE_URL**, which you set up in the same file.

The two parts of the server that use the secret, the login router and the middleware that checks tokens, read it straight from `process.env.ACTIVE_TOKEN_SECRET`, in the same way as the Custard Cream Server. Then when you read the code that makes or checks a token, you can see exactly where the secret comes from. The `start` function in **server.js** checks that both environment variables have been set before it starts the server.

> **What about .env files?** Many projects, including the Custard Cream Server, keep their secrets in a file called **.env** in the project folder, and load it when the program starts. It's convenient, but it means the secrets are stored as part of the project. They go wherever the folder goes, and the only thing keeping them off GitHub is a line in the **.gitignore** file. Forgotten **.env** files are one of the most common ways that secrets get out, so in this series we keep secrets out of the project folder altogether.

### Check the token with middleware

A real site has lots of pages that need a logged in user. We could copy the checks from the manage router into every one of them, but it's much neater to write them once, as middleware. We've used middleware written by other people, such as `express.urlencoded` and `cookieParser`. The session server has its own, in **behaviours/authenticateToken.js**:

```javascript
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
```

A middleware function looks like a route, with `req` and `res`, but it is also given a function called `next`. If the middleware calls `next()`, Express passes the request on to the next thing in line, which is the route. If it doesn't, the request stops here. So the middleware either lets a request through, or sends the browser to the login page. It makes the same two checks as the manage router in the demo, and one more. The token might have been made for a user who has since been removed from the database, so it checks that the user still exists. If the token passes all three checks, the middleware puts the user's document into `res.user`, so that the route can use it, and calls `next()`.

This is the router for the members page, in **pages/members.js**:

```javascript
const express = require("express");
const authenticateToken = require("../behaviours/authenticateToken");

const router = express.Router();

// authenticateToken runs first, and only lets the request through if the user has logged in
router.get("/", authenticateToken, (req, res) => {
    res.render("members", { username: res.user.username });
});

module.exports = router;
```

The middleware goes between the address and the route. Express runs `authenticateToken` first, and only runs the route if the middleware calls `next()`. So the route doesn't need to check anything. If it runs, the user has logged in, and their document is in `res.user`. To protect any other page, you add `authenticateToken` to its route in the same way. If every route in a router needs a logged in user, you can add the middleware to the whole router at once, before the routes:

```javascript
router.use(authenticateToken);
```

This is what the Custard Cream Server does in the router for its **manage** page. Remember that middleware only protects a page if you add it. If you make a new page and forget, anyone can see it.

### Run the session server

Install the libraries and start the server:

```bash
cd code/session_server
npm install
npm start
```

Open **http://localhost:3000/members**. You haven't logged in, so the middleware sends you to the login page. If you haven't got a user yet (the session server uses the same users as the password server), follow the link to register. Then log in, and you'll see the members page. Press **Logout**, and try the members page again. The token has gone, so you're sent back to the login page.

To use the session server for your own site, add your own pages in the **pages** and **views** folders, and put `authenticateToken` on the routes that need a logged in user.

### On to the Custard Cream Server

The Custard Cream Server uses everything in the session server, and adds a few more things that a real service needs:

* **Sliding expiry**, so that people who are using the site stay logged in.
* **Roles**. Each user has a role, such as **admin** or **camera**, and more middleware checks that the user has the right role for a page, so that only the camera and the people looking after the server can upload pictures.
* **Tokens for devices**. A camera doesn't have a browser to keep cookies in, so it logs in by asking for its token as JSON, and sends it back in the header of each request.
* **Going back to the page you asked for**. If you ask for a protected page before you've logged in, the server remembers which page it was, and takes you there after you log in.

You can find it at [https://github.com/CrazyRobMiles/custard-cream-server](https://github.com/CrazyRobMiles/custard-cream-server). With the howtos in this series behind you, you should be able to find your way around its code.

## What next?

You can now make a server that lets people register, stores their passwords safely, remembers who has logged in, and protects its pages. These are the parts that the Custard Cream Server uses to make sure that only the people (and cameras) you trust can manage and upload pictures.

[home](/README.md)
