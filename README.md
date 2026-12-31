My personal blogging website. Lives on Github Pages `noahgarrahan-byte.github.io`. The name was inspired by the old names for the top and bottom quarks.

## Writing and uploading a post
To write and upload a post, I go to **app.pagescms.org** sign in with Github and open this repo. Then I can add a title, type, topic and summary and write in rich text. Then I can publish on Pages.
Alternatively, I can write one in the code but this is more difficult. 

## How the site is built
Each page is a html file. Each post is a .md file. `posts-index.js` is a collection of all the posts. The posts themselves I wrote in obsidian and then uploaded to pages.

## Comments
I used [utterances](https://utteranc.es) to allow for signed in Github users to comment on posts. It saves each comment as a Github issue.
  
## Themes
I added a 'fun' switch and a dark/light mode toggle. The fun mode changes the font to an early Mac font and shoots confetti cannons. 

## Wiki Links
I was inspired by Gwern.net for the wiki links. Wiki.js does the linking and wiki-words.js is the list of words to look for. To make a new word link to Wikipedia I add it to the list.

## Changing things
**Colours and fonts:** they're all set in `:root` blocks at the top of `style.css`, `editorial.css` and `typography.css`. The later files override earlier ones
- **The menu:** the nav is copied into every single page instead of being shared. If I want to change it, I search for `<nav class="nav panel"` and edit each copy. .
- **Sidenotes:** inside a post I can write `^[like this]` and it floats out into the margin on wide screens.
- **Cache-busting:** my CSS and JS links have `?v=` numbers on the end (like `fun.css?v=3`). If I edit one of those files I have to bump the number.

Thanks for reading!
