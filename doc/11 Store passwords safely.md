# Store passwords safely

In the [form input server](/doc/10%20Get%20information%20from%20a%20form.md) we got a username and password from a login page, and printed them on the console. A real server needs to remember each user's password, so that it can check it when they log in. That means storing the passwords in the database. In this howto we'll make a server that lets people register and then log in, and we'll store the passwords in a way that means nobody can read them, not even the person running the server.

## Don't store the password

The obvious way to store a password is to put it in the database, and then compare it with what the user types when they log in. This works, but it's very dangerous. Anyone who can see the database can read every password. That might be someone who gets hold of your connection string, someone who steals a backup, or just you, looking at the users collection in the [database browser](/doc/09%20Make%20a%20database%20browser.md). Lots of people use the same password for many sites, so a list of passwords stolen from your little Pi server could let someone into their email or their bank.

So we don't store the password. Instead we store a **hash** of it. A hash is made by scrambling the password with a calculation that only works one way. It's easy to turn a password into a hash, but there's no way to turn a hash back into the password. This is sometimes called **one-way encryption**. Ordinary encryption can be undone by someone who has the key, but a hash can't be undone by anyone.

If we can't get the password back, how can we check it? When the user logs in, we make a hash of the password they type, and compare it with the hash in the database. If the hashes match, the password was right. The server never needs to know what the password actually is.

### bcrypt

We'll make the hashes with a library called **bcrypt**. It was designed for storing passwords, and it does two clever things:

* **It's slow on purpose.** Someone who steals your hashes can still try to guess the passwords. They make a hash of each guess and see if it matches. A fast hash would let them try billions of guesses a second. bcrypt repeats its calculation many times, so that each hash takes a noticeable time to make. That doesn't matter when one person logs in, but it makes guessing millions of passwords very slow. You choose how slow by setting the number of **salt rounds**. Each extra round doubles the time.
* **It adds salt.** Before it makes the hash, bcrypt mixes in some random characters, called the **salt**. Every hash gets a different salt, so two people with the same password get different hashes. Someone looking at the database can't tell that they have the same password, and an attacker has to guess each password separately. The salt is stored in the hash, so bcrypt can use it again when it checks a password.

## Try it out

The finished programs for this howto are in the **code/password_server** folder. Install the libraries it needs:

```bash
cd code/password_server
npm install
```

This installs **bcrypt**, along with **express**, **ejs** and **mongoose**. If you want to use bcrypt in your own projects, install it with `npm install bcrypt`.

The **hash_demo.js** program shows what bcrypt does:

```javascript
const bcrypt = require("bcrypt");

async function hashDemo() {
    const password = "custardcream";

    // Make two hashes of the same password
    const firstHash = await bcrypt.hash(password, 10);
    const secondHash = await bcrypt.hash(password, 10);

    console.log(`Password:    ${password}`);
    console.log(`First hash:  ${firstHash}`);
    console.log(`Second hash: ${secondHash}`);

    // Check two passwords against the first hash
    const rightMatches = await bcrypt.compare("custardcream", firstHash);
    const wrongMatches = await bcrypt.compare("bourbon", firstHash);

    console.log(`custardcream matches: ${rightMatches}`);
    console.log(`bourbon matches:      ${wrongMatches}`);
}

hashDemo();
```

It uses two bcrypt functions:

* `bcrypt.hash(password, 10)` makes a hash of a password, using 10 salt rounds.
* `bcrypt.compare(password, hash)` checks a password against a hash. It takes the salt out of the hash, makes a hash of the password with the same salt, and gives back `true` if the two hashes match.

Both functions take a while to finish, so we use `await` to wait for them. Run the program:

```bash
node hash_demo.js
```

You'll see something like this:

```
Password:    custardcream
First hash:  $2b$10$1SGfd1Xqo8SBVYzfZBwxquEe7WBjFQpL0Mjq3vMOebwPdItMjOts6
Second hash: $2b$10$zbMk2a/.Qj85xFWmxsDZNeLNm7NRSuaDMdbt4zutyQq6alX73jc9S
custardcream matches: true
bourbon matches:      false
```

Your hashes will be different from these, and they'll be different every time you run the program, because the salt is random. The two hashes of the same password are completely different, but the password still matches. Each hash is made of three parts, separated by `$` characters:

* **2b** is the version of bcrypt that made the hash.
* **10** is the number of salt rounds.
* The rest is the salt (the first 22 characters) followed by the hash itself.

## The application

The password server lets people register with a username and password, and then log in. It is organised in the same way as the [Express server](/doc/08%20Use%20EJS%20to%20render%20pages.md):

```
password_server
├── server.js          sets up the server
├── config.js          the settings for the server
├── hash_demo.js       the bcrypt demo program
├── schemas
│   └── user.js        what we store about each user
├── pages
│   ├── register.js    the router for the register page
│   └── login.js       the router for the login page
└── views
    ├── partials
    │   └── head.ejs   the part of the page head that every page shares
    ├── register.ejs   the template for the register page
    ├── login.ejs      the template for the login page
    └── welcome.ejs    the page shown after a successful login
```

The server stores its users in the database, so you'll need to [store your connection string](/doc/05%20Use%20Mongoose.md#store-the-connection-string) in **DATABASE_URL** before you run it.

### What we store about each user

This is **schemas/user.js**:

```javascript
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    registeredAt: { type: Date, default: Date.now }
});

// The example servers keep their users in the exampleusers collection
module.exports = mongoose.model("User", userSchema, "exampleusers");
```

There is no **password** field. The field is called **passwordHash**, so that nobody reading the code could think that it holds the password. As with the phrase for a picture, `unique: true` asks the database to make sure that no two users have the same username.

### The server

This is **server.js**:

```javascript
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
```

There's nothing new here. It uses `express.urlencoded` to read the forms, as in the form input server, and connects a router for each page.

### Register a user

This is the router for the register page, in **pages/register.js**:

```javascript
const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../schemas/user");

const router = express.Router();

// The number of rounds bcrypt uses to make a hash
// Each extra round doubles the time it takes
const saltRounds = 10;

// Send the register page
router.get("/", (req, res) => {
    res.render("register", { message: "" });
});

// The form on the register page sends its contents here
router.post("/", async (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;

    // Check that the form has been filled in
    if (!usernameInput || !passwordInput) {
        res.render("register", { message: "Please enter a username and a password." });
        return;
    }

    // Check that nobody else is using the username
    const existingUser = await User.findOne({ username: usernameInput });

    if (existingUser) {
        res.render("register", { message: "That username is already taken. Please choose another." });
        return;
    }

    // Make a hash of the password, and store it instead of the password
    const newPasswordHash = await bcrypt.hash(passwordInput, saltRounds);
    await User.create({ username: usernameInput, passwordHash: newPasswordHash });
    console.log(`Registered ${usernameInput}`);

    res.render("login", { message: "You are registered. Now you can log in." });
});

module.exports = router;
```

The POST route makes three checks before it stores anything:

1. It checks that the username and password aren't empty. The form has `required` settings, but as we saw in the form input server, the server can't trust anything that a form sends, so it checks again.
2. It looks for a user with the same username. If there is one, the route shows the register page again with a message, in the same way as the picture servers make sure that each phrase is unique before they store a picture.
3. It uses `bcrypt.hash` to make a hash of the password, and stores the hash in the **passwordHash** field. The password itself is never stored, and the server forgets it as soon as the route finishes. Notice that the route prints the username on the console, but not the password.

When the user is registered, the route shows the login page with a message telling them that they can now log in.

### Log in

This is the router for the login page, in **pages/login.js**:

```javascript
const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../schemas/user");

const router = express.Router();

// Send the login page
router.get("/", (req, res) => {
    res.render("login", { message: "" });
});

// The form on the login page sends its contents here
router.post("/", async (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;

    // Check that the form has been filled in
    if (!usernameInput || !passwordInput) {
        res.render("login", { message: "Please enter a username and a password." });
        return;
    }

    // Find the user
    const user = await User.findOne({ username: usernameInput });

    if (!user) {
        console.log(`Login failed: there is no user called ${usernameInput}`);
        res.render("login", { message: "Wrong username or password." });
        return;
    }

    // Check the password against the hash stored for the user
    const passwordMatches = await bcrypt.compare(passwordInput, user.passwordHash);

    if (!passwordMatches) {
        console.log(`Login failed: wrong password for ${usernameInput}`);
        res.render("login", { message: "Wrong username or password." });
        return;
    }

    console.log(`${usernameInput} logged in`);
    res.render("welcome", { username: user.username });
});

module.exports = router;
```

The POST route finds the user, and then uses `bcrypt.compare` to check the password that was typed against the hash in the database. If they match, it shows the welcome page.

There are two ways that a login can fail: there might be no user with that username, or the password might be wrong. The server prints a different message on the console for each, so that you can see what happened, but it shows the user exactly the same message, "Wrong username or password". If it said "there is no user called rob", someone could use the login page to find out which usernames exist, and then try to guess their passwords.

### The templates

The login and register pages have the same plain form as the [form input server](/doc/10%20Get%20information%20from%20a%20form.md), with one addition. This is the start of **views/login.ejs**:

```html
<body>
    <h1>Login</h1>
    <% if (message) { %>
        <p><%= message %></p>
    <% } %>
```

The routers give each page a `message`. When the page is first shown the message is empty, and nothing appears. Otherwise the template shows the message in a paragraph above the form. This is the gap in the template we promised in the [form input server](/doc/10%20Get%20information%20from%20a%20form.md), for messages such as "wrong password".

## Run the server

Stop any other servers that are using port 3000, and start the password server:

```bash
npm start
```

You should see:

```
Database connected
Server listening on port 3000
```

Open **http://localhost:3000/register** in your browser, and register a user. You'll see the login page, with a message telling you that you are registered. Log in with the same username and password, and you'll see the welcome page. Then try logging in with the wrong password, and with a username that doesn't exist. The server console shows what happened each time:

```
Registered rob
rob logged in
Login failed: wrong password for rob
Login failed: there is no user called nobody
```

### Look at the stored passwords

Start the [database browser](/doc/09%20Make%20a%20database%20browser.md) and look in the **exampleusers** collection. There's a document for each user you registered. Click on one to see something like this:

```
{
  "_id": "6931f0a0c2b5e4a1d8f3b2c1",
  "username": "rob",
  "passwordHash": "$2b$10$ZaeK75eOg.7SdmWwY0fLU.Z.8aGXDITDEixvX2oDg12nw819eV1.m",
  "registeredAt": "2026-12-05T16:36:32.305Z",
  "__v": 0
}
```

The password isn't there. Even though you made the user yourself, there's no way you can find out the password from what's in the database. Register two users with the same password, and you'll see that their hashes are different.

## Things worth noting

* **bcrypt keeps passwords safe in the database, not on the network.** The password still travels from the browser to the server as plain text, as you saw in the developer tools in the form input server. A site on the internet must use **HTTPS** as well.
* **Choose the number of salt rounds carefully.** More rounds make the hashes harder to attack, but make every login slower. On a Raspberry Pi 5, 10 rounds take a fraction of a second, and each extra round doubles that. If you make the number bigger, the users you've already registered can still log in, because the number of rounds is stored in each hash.
* **Nobody can tell a user their password.** If someone forgets their password, the server can't look it up and send it to them. All it can do is let them set a new one. If a site ever emails you your old password, it isn't storing it safely.
* **The server doesn't remember who has logged in.** When you log in, you see the welcome page, but if you go to another page, the server has no idea who you are. To fix that, we need a **session**, which we'll look at in [the next howto](/doc/12%20Remember%20who%20has%20logged%20in.md).

## Try it yourself

* Change the number of salt rounds in **hash_demo.js** to 12, then 14, and see how much longer the program takes to run. Then register a user with the password server, change `saltRounds` in **pages/register.js**, restart the server, and check that the user can still log in.
* Make the register page ask for the password twice, and check that both copies are the same before making the hash. Give the second box a different `name`, such as **confirmPassword**.
* Make the register page refuse passwords that are shorter than eight characters. Remember to check this in the router, not just in the form.
* Add a **change password** page. It should ask for the username, the old password and a new password. Use `bcrypt.compare` to check the old password, then make a hash of the new one and store it with `user.passwordHash = ...` and `await user.save()`, as in the [view counter](/doc/07%20Update%20a%20database.md).

## What next?

The server can now register users and check their passwords, without ever storing a password. Next we'll add sessions, so that the server can [remember who has logged in](/doc/12%20Remember%20who%20has%20logged%20in.md), and only lets in the people (and cameras) that you trust.

[home](/README.md)
