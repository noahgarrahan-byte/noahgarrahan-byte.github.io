# T&B

A hand-built personal website: plain HTML, CSS and a little JavaScript. No frameworks, no build step. Served free on GitHub Pages at `noahgarrahan-byte.github.io`.

**To look at it:** double-click `index.html`, or serve the folder with any static file server.

## What's in the folder

```
index.html          the homepage (with "Latest writing")
about.html          About
writing.html        every post, as a dated list
projects.html       Projects
links.html          Links
style.css           base fonts, colours and layout (pixel style)
editorial.css       the newer editorial look layered on top
typography.css      font choices for the editorial look
site-data.js        every post's details + the "Currently" box — ONE place to edit
site.js             fills the repeated lists on each page from site-data.js
fonts/              the pixel fonts used by style.css
posts/
  sieve.html        a post with its own look: graph paper, margin notes, a JavaScript grid
  receipt.html      a post with its own look: a till receipt
  short-list.html   a post with its own look: a zine-style list
  _template.html    copy this to start a new post
```

The three stylesheets load in order: `style.css`, then `editorial.css`, then
`typography.css`. Each later file overrides the one before, which is how the
site moved from the pixel look to the editorial look.

## Adding a new post

1. Copy `posts/_template.html` to a new name, e.g. `posts/my-post.html`, and write it.
2. Add an entry to the `POSTS` list at the top of `site-data.js`, at the position
   that keeps the list newest-first. That's it — the homepage's "Latest writing"
   and the Writing page's table update themselves, because `site.js` builds them
   from `site-data.js` when the page loads.

If JavaScript is switched off, those lists stay empty. Everything else on the
site still works.

## Changing things

- **Colours and fonts:** the `:root` blocks in `style.css`, `editorial.css` and
  `typography.css` (later files win).
- **"Currently…" box:** edit `CURRENTLY` in `site-data.js`. It updates on every page.
- **The menu:** it's copied into every page. Search for `<nav class="nav panel"`.

## Putting it online

This repo *is* the website: push to `main` and GitHub Pages publishes it
automatically at `https://noahgarrahan-byte.github.io/`. Keep `index.html` at
the top level.
