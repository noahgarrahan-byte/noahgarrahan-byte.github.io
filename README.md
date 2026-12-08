# Truth & Beauty

A hand-built personal website: plain HTML, CSS, Markdown posts and a little JavaScript. No frameworks. Served free on GitHub Pages at `noahgarrahan-byte.github.io`.

## Writing a post (the easy way)

1. Go to **app.pagescms.org**, sign in with GitHub, and open this repository.
2. Click **Posts → Create new**, fill in the title/date/kind/topic/summary, and write in the rich text editor.
3. Publish. Pages CMS commits the file to `posts/`, GitHub Pages redeploys, and the post appears on the site.

That's the whole flow — no code, no git commands.

## How the site works

- Pages are plain HTML: `index.html`, `about.html`, `writing.html`, `projects.html`, `links.html`, and `post.html` (the post viewer).
- Posts are Markdown files in `posts/` with a small block of metadata at the top (title, date, kind, topic, blurb).
- `posts-index.js` is **generated** — don't edit it. A GitHub Action (`.github/workflows/posts-index.yml`) rebuilds it from `posts/*.md` on every push, and `site.js` uses it to fill in the post lists on each page.
- `post.html?p=<file-name>` fetches and renders a post's Markdown in the browser.
- `site-data.js` holds the "Currently…" box. `site.js` fills it into every page.
- `.pages.yml` configures Pages CMS (which fields editors see).

## Writing a post (the code way)

1. Copy `posts/_template.md` to `posts/my-post.md` and fill in the top block and the body.
2. Commit and push (or just save the file — the Action rebuilds the index).

## Changing things

- **Colours and fonts:** the `:root` blocks in `style.css`, `editorial.css` and `typography.css` (later files win).
- **"Currently…" box:** edit `CURRENTLY` in `site-data.js`.
- **The menu:** it's copied into every page. Search for `<nav class="nav panel"`.
- **Sidenotes:** in a post body, write `^[like this]` — on wide screens it floats into the right margin, on narrow screens it becomes a small inline aside.
- **Dark mode:** the ☾/☼ button top-right; choice is remembered per browser.

## Limits worth knowing

- Posts only render when the site is served over HTTP(S) — double-clicking `post.html` from disk won't load them (browser security blocks `fetch` on `file://`). Everything else works offline.
- Markdown is rendered in the browser by `vendor/marked.min.js`. It's your own content, so no sanitising step.
