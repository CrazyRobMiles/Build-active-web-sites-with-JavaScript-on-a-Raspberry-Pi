# Get information from a form

So far, the only information our servers have received from users is the pictures sent by the upload program, and the phrases in the addresses of the pages. A real site needs to ask people things, for example their name and password when they log in. A web page asks for information by using a **form**. In this howto we'll make a tiny server that shows a login page, and prints what the user typed into the form on the server console. It doesn't check the password or log anyone in. It just shows you how the information in a form gets from the browser to the server. We'll use this later in the series to add proper logins.

## The application

The finished application is in the **code/form_input_server** folder:

```
form_input_server
├── server.js          sets up the server
├── pages
│   └── login.js       the router that shows the login page and receives the form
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
    <label for="login-username">Username:</label>
    <input type="text" id="login-username" name="username" required>
    <label for="login-password">Password:</label>
    <input type="password" id="login-password" name="password" required>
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
* `id` connects the box to its `<label>`, which has the same value in its `for` setting. If you click on the label, the cursor moves to the box. The `id` is only used inside the page, and it doesn't have to match the `name`. Each `id` must be different from every other `id` in the page, so we've put **login-** on the front. If you add another form to the page later, such as one to sign up, its boxes can have ids like **signup-username** without clashing with these.

The page doesn't have any styles or layout, so it looks very plain. The labels, the boxes and the button are all on one line:

![Screenshot of the plain login page, with the labels, boxes and button all on one line](/images/Form%20input%2001%20plain%20login.png)

That's deliberate. This howto is about how a form works, and the form works in exactly the same way however it looks. Later in the series, in [Putting on the style](/doc/13%20Putting%20on%20the%20style.md), we'll find out how to lay out the page and make it look much nicer.

## Reading the form

The form in the HTML for the login page is set up to send its contents as a **POST** request to the **/login** route on the server. When the user presses the **Login** button, the browser takes the `name` of each box and what was typed into it, and sends them in the body of the request as a single line of text:

```
username=user%40mailserver.com&password=supertopsecret
```

The `&` separates the values, and `=` separates each name from its value. If the user types a character that has a special meaning, the browser replaces it with a code, in the same way as the special characters in the connection string. Each code is a `%` followed by a number. You can see one in the username: the `@` has been replaced with `%40`. An `&` would become `%26` and an `=` would become `%3D`, so that they can't be mistaken for the separators. This way of writing values is called **URL encoding**.

The number after the `%` is the code that the computer uses to store the character, written in **hexadecimal**. Hexadecimal is a way of writing numbers that counts in sixteens rather than tens. It uses the digits **0** to **9**, and then the letters **A** to **F** for the values ten to fifteen, which is why a code can contain a letter, as in `%3D`. The code for `@` is 64, which is four sixteens and no units, so it is written as **40** in hexadecimal. The code for `=` is 61, which is three sixteens and thirteen units. Thirteen is written as **D**, so `=` becomes `%3D`. The `%` character itself has to be encoded too (as `%25`), so that the server doesn't mistake it for the start of a code.

We don't want to have to take this text apart ourselves, so the server uses **middleware** to do it. Middleware is code that Express runs on a request before it reaches a route. You've met middleware before: the upload route uses `express.raw` to read the bytes of a picture. This server uses `express.urlencoded`, which reads URL encoded text, turns any codes back into the characters they stand for, and puts the values in an object called `req.body`. The `extended: false` setting tells it to use the simple version, which is all a form like this needs.

So when the request reaches the **/login** route, the value from the box called **username** is in `req.body.username`, and the value from the box called **password** is in `req.body.password`, with the `%40` turned back into `@`. As you'll see in the router below, the route puts them into variables, prints them on the console, and sends back a short message so the user knows that something happened.

## The server

The server is organised in the same way as the [Express server](/doc/08%20Use%20EJS%20to%20render%20pages.md). This is **server.js**:

```javascript
const express = require("express");
const path = require("path");

const login = require("./pages/login");

const port = 3000;

const app = express();

// Pages are made from the templates in the views folder
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// The browser sends the contents of a form as text that looks like this:
// username=rob&password=secret
// This middleware reads that text and puts the values into req.body
app.use(express.urlencoded({ extended: false }));

// The login page is handled by its own router
app.use("/login", login);

app.listen(port);
console.log(`Server listening on port ${port}`);
```

The `app.use("/login", login)` line connects the login router to the address **/login**. The router is in **pages/login.js**:

```javascript
const express = require("express");

const router = express.Router();

// Send the login page
router.get("/", (req, res) => {
    res.render("login");
});

// The form on the login page sends its contents here
router.post("/", (req, res) => {
    const usernameInput = req.body.username;
    const passwordInput = req.body.password;

    console.log(`Username: ${usernameInput}`);
    console.log(`Password: ${passwordInput}`);

    res.send("Thank you. Look at the server console to see what you typed.");
});

module.exports = router;
```

The router has two routes. They both handle the address **/login**, but for different kinds of request:

* `router.get("/", ...)` handles GET requests, which is what the browser sends when you type **/login** into the address bar. It uses EJS to make the login page from the template and sends it to the browser. The template doesn't have any gaps in it yet, but we'll need them later, to show messages such as "wrong password".
* `router.post("/", ...)` handles POST requests, which is what the form sends when the user presses **Login**. So the page asks for the information, and the same address receives it.

## Run the server

Stop any other servers that are using port 3000, and start the form input server:

```bash
npm start
```

You should see:

```
Server listening on port 3000
```

Open **http://localhost:3000/login** in your browser (or use the address of your Pi, such as **http://yourpi.local:3000/login**, from another computer). You'll see the login page. Type a username and a password and press **Login**. The browser shows the thank you message, and the server console shows what you typed:

```
Username: user@mailserver.com
Password: supertopsecret
```

Try pressing **Login** with one of the boxes empty. The browser asks you to fill it in, and doesn't send the form. Then try a password with some special characters in it, such as `a&b=c`. The server prints it exactly as you typed it, because `express.urlencoded` has turned the codes back into characters.

### See what the browser sends

Most browsers have **developer tools**, which let you look at the messages that a page sends and receives. In Chrome, Edge or Firefox, press **F12** to open them, and select the **Network** tab. Then fill in the form and press **Login**. A request called **login** appears in the list. Click on it, and look for **Payload** (in Chrome or Edge) or **Request** (in Firefox). You'll see the username and password that the browser sent, and you can select **view source** to see the URL encoded text.

## Send the form from a program

A browser isn't the only thing that can send a form. Any program that can make a POST request can send the same text, and the server can't tell the difference. The **code/python** folder contains **form_login.py**:

```python
import requests

response = requests.post(
    "http://localhost:3000/login",
    data={"username": "user@mailserver.com", "password": "supertopsecret"}
)

print("The server replied:", response.text)
```

This looks a lot like the upload program from [Make a database server](/doc/06%20Make%20a%20database%20server.md). The difference is that `data` is a dictionary of names and values, rather than a picture. When `requests` is given a dictionary, it does what the browser does with a form. It URL encodes the values, joins them together with `&` and `=`, and sends them in the body of a POST request. The names in the dictionary are the `name` settings of the boxes in the form.

Leave the server running, open another terminal and run the program:

```bash
cd code/python
python form_login.py
```

The program prints the reply from the server:

```
The server replied: Thank you. Look at the server console to see what you typed.
```

and the server console shows the username and password, exactly as if they had been typed into the login page.

### How the camera logs in to upload pictures

The upload program we've used so far doesn't say who is sending the picture, so anyone who knows the address of your server can send it pictures. The [Custard Cream Camera](https://github.com/CrazyRobMiles/custard-cream-camera) is a Python program that sends its pictures to the [Custard Cream Server](https://github.com/CrazyRobMiles/custard-cream-server), and the server only accepts pictures from users who have logged in. The camera has its own account on the server, and it logs in using a program in the same way as **form_login.py**. Each upload takes two steps. This is a simplified version of the code in the camera:

```python
# Step 1: send the username and password, and get a token back
response = requests.post(
    f"{server}/login",
    json={"email": email, "password": password},
    headers={"Accept": "application/json"}
)
token = response.json()["token"]

# Step 2: send the picture, with the token to show who is sending it
with open(image_path, "rb") as image:
    response = requests.post(
        f"{server}/pictures",
        headers={"Authorization": f"Bearer {token}"},
        files={"image": image}
    )
```

* In step 1, the camera sends its username and password to **/login**, just as **form_login.py** does. The Custard Cream Server uses email addresses as usernames. The camera uses `json` rather than `data`, which sends the values in a different format called JSON, but the server receives the same two values. The `Accept` header tells the server that the reply should be data for a program, not a web page.
* The server checks the password. If it is right, the server replies with a **token**. This is a string that proves that the camera has logged in, and that runs out after a while.
* In step 2, the camera sends the picture to **/pictures**, with the token in a header called `Authorization`. The server checks the token before it stores the picture. The password is only sent once, at the start, and the token does the rest.

The camera doesn't keep its username and password in its code. It reads them from environment variables, in the same way that our servers read **DATABASE_URL**.

This server can't do any of that yet. It doesn't check the password, and it doesn't make tokens. We'll add those things in the next two howtos, in [Store passwords safely](/doc/11%20Store%20passwords%20safely.md) and [Remember who has logged in](/doc/12%20Remember%20who%20has%20logged%20in.md).

## Things worth noting

* **Never print or store passwords like this in a real server.** This server prints the password so that you can see that it arrived. A real server should never write a password anywhere that people can read it, including the console and log files. In [Store passwords safely](/doc/11%20Store%20passwords%20safely.md) we'll store passwords in a way that means even the person running the server can't read them.
* **The password travels across the network as plain text.** The developer tools show you exactly what the browser sends, and anyone who can watch the messages on your network could see the same thing. On a home network that's not a big worry, but a site on the internet must use **HTTPS**, which encrypts everything that passes between the browser and the server.
* **The server can't trust anything in a form.** The `required` setting is checked by the browser, not the server. A program (or a person using the developer tools) can send the server anything at all, including empty values, or no values. Any rules about what is allowed must be checked again by the server.

## Try it yourself

* Make the server check that neither value is empty before it prints them. Use the **Network** tab or a program such as `curl` to send the server a form with an empty password: `curl -d "username=rob&password=" http://localhost:3000/login`
* Add a third box to the form, for example to ask for the user's favourite biscuit. Give it a `name`, and print its value on the server console. You only need to change the template and the POST route in the login router.
* Instead of the thank you message, make a template called **welcome.ejs** that says hello to the user by name. The route can use `res.render("welcome", { username: usernameInput })`, and the template can show the name with `<%= username %>`. Try typing some HTML into the username box, such as `<b>Rob</b>`, to check that EJS shows it as text.

## What next?

The server can now get information from the people using it. Next we'll use the form to [register users and check their passwords](/doc/11%20Store%20passwords%20safely.md). The login page still looks very plain, but at the end of the series we'll find out how to make it look much better by [putting on the style](/doc/13%20Putting%20on%20the%20style.md).

[home](/README.md)
