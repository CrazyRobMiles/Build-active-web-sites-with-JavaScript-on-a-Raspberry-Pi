# Get information from a form

So far, the only information our servers have received from users is the pictures sent by the upload program, and the phrases in the addresses of the pages. A real site needs to ask people things, for example their name and password when they log in. A web page asks for information by using a **form**. In this howto we'll make a tiny server that shows a login page, and prints what the user typed into the form on the server console. It doesn't check the password or log anyone in. It just shows you how the information in a form gets from the browser to the server. We'll use this in the next howto to add proper logins.

## The application

The finished application is in the **code/form_input_server** folder:

```
form_input_server
├── server.js          shows the login page and receives the form
└── views
    └── login.ejs      the template for the login page
```

Install the libraries it needs:

```bash
cd code/form_input_server
npm install
```

This installs **express** and **ejs**. The server doesn't use the database, so it doesn't need **mongoose**, and you don't need to set **DATABASE_URL** to run it.

## The login page

This is the form in **views/login.ejs**:

```html
<form action="/login" method="POST">
    <label for="username">Username:</label>
    <input type="text" id="username" name="username" required>
    <label for="password">Password:</label>
    <input type="password" id="password" name="password" required>
    <button type="submit">Login</button>
</form>
```

Everything between `<form>` and `</form>` is part of the form. The two settings in the `<form>` tag say what happens when the user presses the button:

* `action="/login"` is the address that the browser sends the form to.
* `method="POST"` tells the browser to send the information in the body of a **POST** request. When you type an address into a browser, it sends a **GET** request, which asks for a page. A POST request sends information to the server. The upload program uses POST requests to send pictures in the same way.

Each `<input>` tag makes a box for the user to type into:

* `name` is the most important setting. It is the name that the server uses to find the value. The server never sees the `id` or the label, only the `name` and what the user typed.
* `type="password"` shows dots instead of the letters you type, so that nobody can read the password over your shoulder. This only changes what is shown on the screen. The password is still sent to the server exactly as it was typed.
* `required` stops the browser from sending the form if the box is empty.
* `id` connects the box to its `<label>`, which has the same value in its `for` setting. If you click on the label, the cursor moves to the box.

The page doesn't have any styles or layout, so it looks very plain. The labels, the boxes and the button are all on one line:

![Screenshot of the plain login page, with the labels, boxes and button all on one line](/images/Form%20input%2001%20plain%20login.png)

That's deliberate. This howto is about how a form works, and the form works in exactly the same way however it looks. In the next howto we'll find out how to lay out the page and make it look much nicer.

## The server

This is **server.js**:

```javascript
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
```

The server has two routes, and they both use the address of a page, but in different ways:

* `app.get("/", ...)` handles GET requests for the home page. It uses EJS to make the login page from the template and sends it to the browser. The template doesn't have any gaps in it yet, but we'll need them in the next howto, to show messages such as "wrong password".
* `app.post("/login", ...)` handles POST requests sent to **/login**, which is where the form sends its contents. A GET request for **/login** won't reach this route, because it only handles POST requests.

### Reading the form

When the user presses the **Login** button, the browser takes the `name` of each box and what was typed into it, and sends them in the body of the request as a single line of text:

```
username=rob&password=secret
```

The `&` separates the values, and `=` separates each name from its value. If the user types a character that has a special meaning, such as `&` or `=`, the browser replaces it with a code, in the same way as the special characters in the connection string. This way of writing values is called **URL encoding**.

We don't want to have to take this text apart ourselves, so the server uses **middleware** to do it. Middleware is code that Express runs on a request before it reaches a route. You've met middleware before: the upload route uses `express.raw` to read the bytes of a picture. This server uses `express.urlencoded`, which reads URL encoded text, turns any codes back into the characters they stand for, and puts the values in an object called `req.body`. The `extended: false` setting tells it to use the simple version, which is all a form like this needs.

So when the request reaches the **/login** route, the value from the box called **username** is in `req.body.username`, and the value from the box called **password** is in `req.body.password`. The route puts them into variables, prints them on the console, and sends back a short message so the user knows that something happened.

## Run the server

Stop any other servers that are using port 3000, and start the form input server:

```bash
npm start
```

You should see:

```
Server listening on port 3000
```

Open **http://localhost:3000** in your browser (or use the address of your Pi, such as **http://yourpi.local:3000**, from another computer). You'll see the login page. Type a username and a password and press **Login**. The browser shows the thank you message, and the server console shows what you typed:

```
Username: rob
Password: secret
```

Try pressing **Login** with one of the boxes empty. The browser asks you to fill it in, and doesn't send the form. Then try a password with some special characters in it, such as `a&b=c`. The server prints it exactly as you typed it, because `express.urlencoded` has turned the codes back into characters.

### See what the browser sends

Most browsers have **developer tools**, which let you look at the messages that a page sends and receives. In Chrome, Edge or Firefox, press **F12** to open them, and select the **Network** tab. Then fill in the form and press **Login**. A request called **login** appears in the list. Click on it, and look for **Payload** (in Chrome or Edge) or **Request** (in Firefox). You'll see the username and password that the browser sent, and you can select **view source** to see the URL encoded text.

## Things worth noting

* **Never print or store passwords like this in a real server.** This server prints the password so that you can see that it arrived. A real server should never write a password anywhere that people can read it, including the console and log files. In the next howto we'll store passwords in a way that means even the person running the server can't read them.
* **The password travels across the network as plain text.** The developer tools show you exactly what the browser sends, and anyone who can watch the messages on your network could see the same thing. On a home network that's not a big worry, but a site on the internet must use **HTTPS**, which encrypts everything that passes between the browser and the server.
* **The server can't trust anything in a form.** The `required` setting is checked by the browser, not the server. A program (or a person using the developer tools) can send the server anything at all, including empty values, or no values. Any rules about what is allowed must be checked again by the server.

## Try it yourself

* Make the server check that neither value is empty before it prints them. Use the **Network** tab or a program such as `curl` to send the server a form with an empty password: `curl -d "username=rob&password=" http://localhost:3000/login`
* Add a third box to the form, for example to ask for the user's favourite biscuit. Give it a `name`, and print its value on the server console. You only need to change the template and the **/login** route.
* Instead of the thank you message, make a template called **welcome.ejs** that says hello to the user by name. The route can use `res.render("welcome", { username: usernameInput })`, and the template can show the name with `<%= username %>`. Try typing some HTML into the username box, such as `<b>Rob</b>`, to check that EJS shows it as text.

## What next?

The server can now get information from the people using it, but its login page looks very plain. Next we'll find out how to make it look much better by [putting on the style](/doc/11%20Putting%20on%20the%20style.md). Then we'll use the form to add logins and sessions, so that a server knows who is using it, and only lets in the people (and cameras) that you trust.

[home](/README.md)
