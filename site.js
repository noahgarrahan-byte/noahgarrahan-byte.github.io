/* ==========================================================================
   SITE SCRIPT — fills in the repeated bits of every page.
   It reads site-data.js and writes into the empty placeholders left in the
   HTML (look for the comments that say "filled in by site.js").
   If JavaScript is off, those lists just stay empty.
   ========================================================================== */

(function () {
  "use strict";

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined) { node.textContent = text; }
    return node;
  }

  function makeTime(post) {
    var time = document.createElement("time");
    time.setAttribute("datetime", post.iso);
    time.textContent = post.date;
    return time;
  }

  /* Posts are markdown files in posts/, viewed through post.html. */
  function postUrl(post) {
    return "post.html?p=" + encodeURIComponent(post.file);
  }

  /* The "Currently…" box on every page. */
  document.querySelectorAll(".currently .panel-body").forEach(function (box) {
    var dl = document.createElement("dl");
    ["reading", "learning", "working"].forEach(function (key) {
      dl.appendChild(make("dt", null, key));
      dl.appendChild(make("dd", null, CURRENTLY[key]));
    });
    box.appendChild(dl);
    box.appendChild(make("p", "stamp", "updated " + CURRENTLY.updated));
  });

  /* The diary table on writing.html: one row per post.
     With no posts yet, leave a friendly placeholder row. */
  document.querySelectorAll("table.diary tbody").forEach(function (tbody) {
    if (POSTS.length === 0) {
      var emptyRow = document.createElement("tr");
      var emptyCell = document.createElement("td");
      emptyCell.colSpan = 3;
      emptyCell.className = "empty";
      emptyCell.textContent = "No posts yet — check back soon.";
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
      return;
    }
    POSTS.forEach(function (post) {
      var tr = document.createElement("tr");

      var tdDate = document.createElement("td");
      tdDate.appendChild(makeTime(post));
      tr.appendChild(tdDate);

      var tdTitle = document.createElement("td");
      tdTitle.className = "t";
      var link = make("a", null, post.title);
      link.href = postUrl(post);
      tdTitle.appendChild(link);
      tr.appendChild(tdTitle);

      var tdKind = document.createElement("td");
      tdKind.className = "kind-col";
      tdKind.appendChild(make("span", "kind", post.kind));
      tr.appendChild(tdKind);

      tbody.appendChild(tr);
    });
  });

  /* The "Latest writing" list on the homepage. The newest post gets the
     "lead" treatment (bigger number and title), like before. */
  document.querySelectorAll("ul.toc").forEach(function (ul) {
    if (POSTS.length === 0) {
      var empty = document.createElement("li");
      empty.className = "toc-item";
      empty.appendChild(make("span", "toc-num", "\u2013"));
      empty.firstChild.setAttribute("aria-hidden", "true");
      var emptyBody = document.createElement("div");
      emptyBody.appendChild(make("p", "toc-blurb", "No posts yet — check back soon."));
      empty.appendChild(emptyBody);
      ul.appendChild(empty);
      return;
    }
    POSTS.forEach(function (post, i) {
      var li = document.createElement("li");
      li.className = i === 0 ? "toc-item lead" : "toc-item";

      var num = document.createElement("span");
      num.className = "toc-num";
      num.setAttribute("aria-hidden", "true");
      num.textContent = String(POSTS.length - i).padStart(2, "0");
      li.appendChild(num);

      var body = document.createElement("div");

      var title = document.createElement("h3");
      title.className = "toc-title";
      var titleLink = make("a", null, post.title);
      titleLink.href = postUrl(post);
      title.appendChild(titleLink);
      body.appendChild(title);

      var meta = document.createElement("p");
      meta.className = "toc-meta";
      meta.appendChild(make("span", "kind", post.kind));
      if (post.topic) {
        meta.appendChild(document.createTextNode(" " + post.topic + " \u00b7 "));
      }
      meta.appendChild(makeTime(post));
      body.appendChild(meta);

      if (post.blurb) {
        body.appendChild(make("p", "toc-blurb", post.blurb));
      }

      li.appendChild(body);
      ul.appendChild(li);
    });
  });

  /* The "Recent posts" list, if a page has one in its sidebar. */
  document.querySelectorAll("ul.recent").forEach(function (ul) {
    POSTS.forEach(function (post) {
      var li = document.createElement("li");
      li.appendChild(makeTime(post));
      var link = make("a", null, post.title);
      link.href = postUrl(post);
      li.appendChild(link);
      ul.appendChild(li);
    });
  });

  /* Dark/light toggle, pinned to the top-right corner of every page.
     The choice is remembered in localStorage; the tiny script in each
     page's <head> applies it before first paint. */
  var toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "theme-toggle";
  toggle.title = "Toggle dark mode";

  function syncToggle() {
    var dark = document.documentElement.dataset.theme === "dark";
    toggle.textContent = dark ? "☼ light" : "☾ dark";
    toggle.setAttribute("aria-pressed", dark ? "true" : "false");
  }

  toggle.addEventListener("click", function () {
    var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* private mode etc. */ }
    syncToggle();
  });

  syncToggle();
  document.body.appendChild(toggle);

  /* Hover previews for links to posts — after The Pond and gwern.net.
     Resting on a post link shows its title, meta and summary. */
  var preview = null;

  function findPost(file) {
    for (var i = 0; i < POSTS.length; i++) {
      if (POSTS[i].file === file) { return POSTS[i]; }
    }
    return null;
  }

  function showPreview(post, anchor) {
    if (!preview) {
      preview = document.createElement("div");
      preview.className = "link-preview";
      document.body.appendChild(preview);
    }
    preview.textContent = "";
    preview.appendChild(make("strong", null, post.title));
    var metaBits = [post.kind, post.topic, post.date].filter(Boolean);
    if (metaBits.length) {
      preview.appendChild(make("p", "lp-meta", metaBits.join(" · ")));
    }
    if (post.blurb) {
      preview.appendChild(make("p", "lp-blurb", post.blurb));
    }
    preview.hidden = false;

    var rect = anchor.getBoundingClientRect();
    var left = Math.min(rect.left, window.innerWidth - 290);
    preview.style.left = Math.max(8, left) + "px";
    var below = rect.bottom + 6;
    var above = rect.top - preview.offsetHeight - 6;
    preview.style.top = (below + preview.offsetHeight > window.innerHeight && above > 8 ? above : below) + "px";
  }

  function hidePreview() {
    if (preview) { preview.hidden = true; }
  }

  document.addEventListener("mouseover", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a || !a.href || a.href.indexOf("post.html") === -1) { hidePreview(); return; }
    var file = "";
    try { file = new URL(a.href).searchParams.get("p") || ""; } catch (err) { /* relative URL */ }
    if (!file) {
      var m = a.href.match(/[?&]p=([^&]+)/);
      file = m ? decodeURIComponent(m[1]) : "";
    }
    var post = file ? findPost(file) : null;
    if (post) { showPreview(post, a); } else { hidePreview(); }
  });

  document.addEventListener("mouseout", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (a && a.href && a.href.indexOf("post.html") !== -1 &&
        !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("a") === a)) {
      hidePreview();
    }
  });

  window.addEventListener("scroll", hidePreview, { passive: true });
})();
