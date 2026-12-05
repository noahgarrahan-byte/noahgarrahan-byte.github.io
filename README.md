# Noah's Webspace

A hand-built personal website: plain HTML, CSS and a few lines of JavaScript. No frameworks, no build step.

**To look at it:** double-click `index.html`. It opens in your browser.

## What's in the folder

```
index.html          the homepage
about.html          About Me
writing.html        every post, as a diary-style list
projects.html       Projects
links.html          Links (and an 88x31 button)
style.css           shared fonts, colours and layout for every page
fonts/              the four pixel fonts, so nothing loads from Google
posts/
  sieve.html        a post with its own look: graph paper, margin notes, a JavaScript grid
  receipt.html      a post with its own look: a till receipt
  short-list.html   a post with its own look: a zine-style list
  _template.html    copy this to start a new post
```

## The idea: every post can look different

The homepage and the pages in the menu share one design (`style.css`). Each post
in `posts/` loads that shared file for fonts and colours, then adds its own
`<style>` block, so a post can change its background, layout or typography
without touching anything else. Open the three example posts to see how different
they can be.

## Adding a new post

1. Copy `posts/_template.html` to a new name, e.g. `posts/my-post.html`, and write it.
2. Add a line to the list in `writing.html`.
3. Add it to the "Latest writing" list in `index.html` (copy one `<li>` block and
   change its number and text) and to "Recent posts" in the right-hand column.

Yes, that's repeating yourself. That's the price of having no tools, and it's
fine for a site this size. If it starts to annoy you, that's the moment to look
at a static site generator, not before.

## Changing things

- **Colours:** the block called `:root` near the top of `style.css`. Change a
  value and it changes everywhere.
- **Fonts:** also in `style.css`: section 1 loads them, `:root` says which
  font is used for what.
- **"Currently…" box and the links on the right:** these are copied into every
  top-level page (`index.html`, `about.html` and so on). Search for
  `Currently` and `Elsewhere` and edit each one.
- **Your photo:** put it in a new `images/` folder. In `index.html`, find the
  comment above `<figure class="photo">` for exactly what to paste in.
- **Your email, GitHub and LinkedIn:** search for `you@example.com`,
  `github.com` and `linkedin.com` in the HTML files.

## Everything is placeholder

The words in this folder are samples to show the design working: the intro, the
"Currently…" box, the three posts' dates, the About page and the link blurbs.
Replace them with your own. Check each blurb on the Links page and the
short-list post against the actual sites before publishing, since I wrote
them without visiting every one.

## Putting it online

Upload the whole folder, keeping its structure, to any static host. Neocities,
GitHub Pages and Netlify all do this for free. `index.html` must stay at the
top level.
