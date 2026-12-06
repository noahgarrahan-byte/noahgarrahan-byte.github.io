/* ==========================================================================
   SITE DATA — everything that appears on more than one page lives here.
   site.js reads this file and fills in the lists on each page, so you only
   ever edit things in ONE place. This file is plain JavaScript: it runs in
   the browser, no build step, works offline.
   ========================================================================== */

/* Every piece of writing, NEWEST FIRST.
   - title : what readers see
   - href  : the file in posts/
   - iso   : the date as YYYY-MM-DD (used by <time datetime>)
   - date  : the date as you want it displayed
   - kind  : note / essay / list / anything you like
   - topic : optional, one or two words (leave out the line if you don't want one)
   - blurb : optional, one line about it (used on the homepage) */
var POSTS = [
  // Copy the shape below for each new post, newest first:
  // {
  //   title: "my first post",
  //   href: "posts/my-first-post.html",
  //   iso: "2026-12-06",
  //   date: "6 Dec 2026",
  //   kind: "essay",
  //   topic: "optional topic",
  //   blurb: "optional one-line summary for the homepage"
  // }
];

/* The "Currently…" box on every page. */
var CURRENTLY = {
  reading: "AI 2027 and Superintelligence by Nick Bostrom",
  learning: "Hyperbolic trig functions",
  working: "This website",
  updated: "5 Dec 2026"
};
