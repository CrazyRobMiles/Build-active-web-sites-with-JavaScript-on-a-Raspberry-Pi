# Putting on the style

The login page in the [form input server](/doc/10%20Get%20information%20from%20a%20form.md) works, but it looks very plain. Everything in the form is on one line, the text is in the browser's standard font, right up against the edge of the window, and the boxes and the button are small and grey. In this howto we'll make the page look much better, without changing how the form works. We'll use a library of styles called **Bootstrap**, and two things that HTML gives us for arranging a page: the `<div>` element and the `class` setting.

## Styles

The look of a web page is set by **styles**. A style says how something should be shown: its font, its colour, the space around it and so on. Styles are written in a language called **CSS**, which stands for "Cascading Style Sheets". You met a style sheet in the [Express server](/doc/08%20Use%20EJS%20to%20render%20pages.md), where **public/site.css** sets the look of the picture pages.

Writing your own styles is a good way to make a site look exactly how you want, but it takes a lot of work to make a page look good on every kind of screen, from a phone to a big monitor. Bootstrap is a style sheet that has already been written for you. It was first made by the people at Twitter, and is now used by millions of sites, including the Custard Cream Server. It contains styles for all the things that a page usually has, such as headings, boxes, buttons and menus, and makes them look good on every size of screen.

## The application

The finished application is in the **code/styled_form_server** folder. It is the [form input server](/doc/10%20Get%20information%20from%20a%20form.md), with a new version of **views/login.ejs**. The programs in **server.js** and **pages/login.js** are the same as before. You can install and run it in the same way:

```bash
cd code/styled_form_server
npm install
npm start
```

Open **http://localhost:3000/login** to see the new login page. Then type a username and password and press **Login**, and you'll see that the form works in exactly the same way as before. Styles only change how a page looks, never what it does.

## The styled login page

This is the new **views/login.ejs**:

```html
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <title>Form Input Server</title>
</head>

<body>
    <div class="container mt-4">
        <h1 class="mb-4">Login</h1>
        <form action="/login" method="POST">
            <div class="mb-3">
                <label for="login-username" class="form-label">Username:</label>
                <input type="text" id="login-username" name="username" required class="form-control">
            </div>
            <div class="mb-3">
                <label for="login-password" class="form-label">Password:</label>
                <input type="password" id="login-password" name="password" required class="form-control">
            </div>
            <button type="submit" class="btn btn-primary">Login</button>
        </form>
    </div>
</body>

</html>
```

The form itself hasn't changed. It has the same `action` and `method`, and the boxes have the same `name` settings, so the server receives exactly the same information. There are three kinds of change: two new lines in the `<head>`, some `<div>` elements, and lots of `class` settings.

### Load Bootstrap

The two new lines in the `<head>` get the page ready for Bootstrap:

* The `<link>` line tells the browser to load the Bootstrap style sheet. The address points to **jsDelivr**, a service that sends out copies of popular libraries for free. The **5.3.3** in the address is the version of Bootstrap, so the page always gets the same version, even when a new one comes out. The browser keeps a copy of the style sheet, so it doesn't have to load it again for every page.
* The `<meta name="viewport" ...>` line tells a phone to show the page at its real size. Without it, a phone pretends to have a big screen and shrinks the page down, so the text is too small to read. Bootstrap needs this line to make pages look good on small screens.

The browser loads the style sheet from the internet, not from your Pi. If the computer running the browser isn't connected to the internet, the page still works, but it looks like the plain page in the form input server. If you want your site to work without the internet, you can download **bootstrap.min.css**, put it in a **public** folder, and send it with `express.static`, in the same way as the Express server sends **site.css**.

### Group things with div

A `<div>` element is a box that holds other parts of the page. It groups things together, so that you can lay out and style everything inside it as one. You can use a `<div>` anywhere in a page, not just in forms, and you can put `<div>`s inside other `<div>`s. Most web pages are built from lots of them.

This page uses `<div>`s in two ways:

* The `<div>` just inside the `<body>` holds the whole page, so that Bootstrap can give it a sensible width and keep it away from the edges of the window.
* Each label and its box are in a `<div>` of their own. This keeps them together, and the `mb-3` class (which we'll look at next) puts a space between one pair and the next.

### Why is the plain page all on one line?

Every browser has its own built-in styles, which it uses for any page that doesn't say otherwise. That's why a page with no styles at all still has big headings and blue links. The built-in styles make some elements, such as `<p>`, `<div>` and `<h1>`, start on a new line. Others, such as labels, boxes and buttons, sit next to each other along a line, like the words in a sentence. The plain page in the form input server only has labels, boxes and a button in its form, so they all sit along one line. To put each label and box on a line of its own, we need to put them inside an element that starts on a new line.

### Why a div and not a paragraph?

You've used paragraphs (`<p>`) in earlier pages, and a paragraph starts on a new line, so you might wonder why we don't use paragraphs to lay out the form.

The built-in styles also put a space above and below each paragraph, but they don't give a `<div>` any space, or any other look of its own. Styles can change all of this. If we put each label and box in a paragraph, we could give the paragraphs exactly the same styles as the `<div>`s in this page, and the page would look the same. So the reason for using a `<div>` isn't how it looks. It's what each element means:

* A `<p>` tells the browser that its contents are a paragraph of text. Programs that read pages, such as the screen readers used by people who can't see the screen, treat it as text.
* A `<div>` means nothing at all. It is just a box for grouping things, which is exactly what we want here.

There is also a practical reason. A paragraph is only allowed to contain text, and things that sit in a line with text, such as labels and boxes. If you put a `<div>` (or another paragraph) inside a `<p>`, the browser ends the paragraph early, and the page isn't arranged the way you expect. A `<div>` can hold anything, so as a page grows, you can add more to each group without it breaking.

### Choose styles with class

The `class` setting picks the styles for an element. You can give it the names of as many styles as you like, separated by spaces. Bootstrap provides hundreds of them. These are the ones that the page uses:

| Class | What it does |
|---|---|
| `container` | Sets the width of the page content and puts it in the middle of the window, with a space at each side. On a big screen the content doesn't stretch all the way across, which makes it easier to read. On a phone it fills the screen. |
| `mt-4` | Puts a space above the element (the **m** stands for margin and the **t** for top). |
| `mb-4`, `mb-3` | Put a space below the element (the **b** stands for bottom). |
| `form-label` | Styles the label of a box, with a little space under it. |
| `form-control` | Styles a box that the user types into. The box fills the width of the page, with rounded corners and some space around the text. It is outlined in blue when the cursor is in it. |
| `btn` | Styles a button, with rounded corners and space around its text. |
| `btn-primary` | Colours a button blue, to show that it does the main thing on the page. |

The numbers in the spacing classes go from **0** (no space) to **5** (a lot of space), so `mb-3` is a bit less space than `mb-4`. There are classes for the other sides too: **s** for the start (left), **e** for the end (right), **x** for both sides and **y** for the top and bottom. So `mx-2` puts a small space on the left and the right of an element.

A button needs two classes. `btn` makes it look like a button, and a second class chooses its colour. You can change the colour by changing the second class. For example, `btn-success` is green and `btn-danger` is red.

## Try it yourself

* Change the **Login** button to `btn btn-success`, or `btn btn-outline-primary`, and see how it looks.
* Make the page narrower on a big screen. Put the form inside `<div class="row"><div class="col-md-6"> ... </div></div>`. Bootstrap divides the width of a **row** into twelve columns, and `col-md-6` tells Bootstrap to make the form six columns (half the width of the page) on a medium or bigger screen. Then make your browser window narrower, and watch the form get wider again when the window gets small.
* Put the form in a **card**, which draws a box with a border around it. Put the form inside `<div class="card"><div class="card-body"> ... </div></div>`.
* Bootstrap has lots more styles. Its website, **https://getbootstrap.com**, has examples of all of them, which you can copy into your pages. Look in the **Forms** section of the documentation for other kinds of input, such as check boxes.
* Go back to the Express server in **code/express_server** and change its templates to use Bootstrap instead of **site.css**. Add the `<link>` and `<meta>` lines to **views/partials/head.ejs**, and every page will get them.

## What next?

You now know how to get information from a form, store passwords safely, remember who has logged in, and make a page look good. The pages in the [password server](/doc/11%20Store%20passwords%20safely.md) and the [session servers](/doc/12%20Remember%20who%20has%20logged%20in.md) are as plain as the form input server was. Try putting on the style for them too. They use the same forms as the login page in this howto, and they all have a **views/partials/head.ejs** file, so you only need to add the Bootstrap lines once to give every page the style sheet.

[home](/README.md)
