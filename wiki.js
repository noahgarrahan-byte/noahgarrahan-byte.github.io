/* ==========================================================================
   WIKI LINKS — turns the words in WIKI_WORDS (wiki-words.js) into links to
   Wikipedia and shows a preview of the article on hover, after gwern.net.

   Runs on the text inside <main> only — nav, footer and sidebars are left
   alone. Existing links, code and headings' markup are never touched
   (text inside <a>, <code> or <pre> is skipped).
   ========================================================================== */

(function () {
  "use strict";

  var terms = (window.WIKI_WORDS || []).slice();
  if (!terms.length) { return; }

  /* Longest first, so "GitHub Pages" wins over "GitHub". */
  terms.sort(function (a, b) { return b.length - a.length; });

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  var pattern = new RegExp(
    "\\b(?:" + terms.map(escapeRe).join("|") + ")\\b",
    "gi"
  );

  function wikiUrl(term) {
    return "https://en.wikipedia.org/wiki/" +
      encodeURIComponent(term).replace(/%20/g, "_");
  }

  /* Wrap every match in a text node with a link, rebuilding the node so
     no HTML in the text can be interpreted. */
  function linkifyTextNode(node) {
    var text = node.nodeValue;
    pattern.lastIndex = 0;
    if (!pattern.test(text)) { return; }

    var frag = document.createDocumentFragment();
    var last = 0;
    var m;
    pattern.lastIndex = 0;
    while ((m = pattern.exec(text)) !== null) {
      if (m.index > last) {
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      }
      var a = document.createElement("a");
      a.className = "wiki-link";
      a.href = wikiUrl(m[0]);
      a.textContent = m[0];
      frag.appendChild(a);
      last = m.index + m[0].length;
    }
    frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }

  function linkify(root) {
    var walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: function (node) {
          var p = node.parentElement;
          if (!p) { return NodeFilter.FILTER_REJECT; }
          if (p.closest("a, code, pre, script, style, .wiki-link")) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    /* Collect first — replacing nodes while walking is fragile. */
    var nodes = [];
    while (walker.nextNode()) { nodes.push(walker.currentNode); }
    nodes.forEach(linkifyTextNode);
  }

  /* Exposed so post.html can re-run it after a post's markdown is
     rendered asynchronously. Safe to call more than once. */
  window.WIKI_LINKIFY = function () {
    document.querySelectorAll("main").forEach(linkify);
  };
  window.WIKI_LINKIFY();

  /* ---- hover preview -------------------------------------------------- */

  var preview = null;
  var previewTimer = null;
  var summaryCache = {};

  function ensurePreview() {
    if (preview) { return preview; }
    preview = document.createElement("div");
    preview.className = "link-preview wiki-preview";
    preview.setAttribute("role", "tooltip");
    document.body.appendChild(preview);
    return preview;
  }

  function positionPreview(anchor) {
    var rect = anchor.getBoundingClientRect();
    var left = Math.min(rect.left, window.innerWidth - 290);
    preview.style.left = Math.max(8, left) + "px";
    var below = rect.bottom + 6;
    var above = rect.top - preview.offsetHeight - 6;
    preview.style.top = (below + preview.offsetHeight > window.innerHeight && above > 8 ? above : below) + "px";
  }

  function showWikiPreview(a) {
    var term = a.textContent;
    var el = ensurePreview();
    el.textContent = "";
    el.appendChild(make("strong", null, term));
    el.appendChild(make("p", "lp-meta", "Wikipedia"));
    var body = make("p", "lp-blurb", "Loading…");
    el.appendChild(body);
    el.hidden = false;
    positionPreview(a);

    if (!summaryCache[term]) {
      summaryCache[term] = fetch(
        "https://en.wikipedia.org/api/rest_v1/page/summary/" +
        encodeURIComponent(term)
      )
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          return d && d.extract ? d.extract : "No summary available.";
        })
        .catch(function () { return "Couldn't reach Wikipedia."; });
    }
    summaryCache[term].then(function (extract) {
      if (preview && !preview.hidden) {
        body.textContent = extract.length > 260 ? extract.slice(0, 257) + "…" : extract;
      }
    });
  }

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined) { node.textContent = text; }
    return node;
  }

  function hideWikiPreview() {
    if (preview) { preview.hidden = true; }
  }

  document.addEventListener("mouseover", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a.wiki-link") : null;
    clearTimeout(previewTimer);
    if (!a) { hideWikiPreview(); return; }
    previewTimer = setTimeout(function () { showWikiPreview(a); }, 250);
  });

  document.addEventListener("mouseout", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a.wiki-link") : null;
    if (a && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("a.wiki-link") === a)) {
      clearTimeout(previewTimer);
      hideWikiPreview();
    }
  });

  window.addEventListener("scroll", function () {
    clearTimeout(previewTimer);
    hideWikiPreview();
  }, { passive: true });
})();
