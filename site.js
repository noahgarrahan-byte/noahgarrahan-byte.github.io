/* ==========================================================================
   SITE SCRIPT — fills in the repeated bits of every page.
   It reads posts-index.js (generated from posts/*.md) and writes into the
   empty placeholders left in the HTML (look for the comments that say
   "filled in by site.js"). If JavaScript is off, those lists stay empty.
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

  /* The diary table on writing.html: one row per post.
     With no posts yet, leave a friendly placeholder row. */
  document.querySelectorAll("table.diary tbody").forEach(function (tbody) {
    if (POSTS.length === 0) {
      var emptyRow = document.createElement("tr");
      var emptyCell = document.createElement("td");
      emptyCell.colSpan = 3;
      emptyCell.className = "empty-note";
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
      emptyBody.appendChild(make("p", "empty-note", "No posts yet — check back soon."));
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

  /* Fun mode — the retro-Mac toggle, pinned next to the theme toggle.
     Switches fonts to the pixel set, gives the page a crosshair cursor,
     and sheds sparkles from the pointer on a canvas above the content.
     The choice lives in localStorage; the tiny script in each page's
     <head> applies data-fun before first paint. */
  var funToggle = document.createElement("button");
  funToggle.type = "button";
  funToggle.className = "fun-toggle";
  funToggle.title = "Toggle fun mode";

  var funSpark = null;
  var funSparkCtx = null;
  var funSand = null;
  var funSandCtx = null;
  var funRaf = null;
  var funLastT = 0;
  var funPointer = { x: -1, y: -1, px: -1, py: -1, energy: 0 };
  var funParticles = [];
  var funScale = 1; /* canvas pixels per CSS pixel */
  var lastSX = -1, lastSY = -1;

  /* Confetti cannons: two pixel cannons on the sparkle canvas fire
     volleys while fun mode is on. When fun mode switches off the
     cannons hide immediately but live confetti keeps falling until
     it leaves the screen (confettiOnly drain mode). */
  var CONFETTI_COLORS = [
    "#e5484d", "#f7b32b", "#f7e14d", "#3fae5a",
    "#3e8ef7", "#9b5de5", "#ff6fa3", "#f5f1e6"
  ];
  var confetti = [];
  var cannonFlash = [0, 0]; /* timestamp of last muzzle flash per side */
  var confettiOnly = false; /* fun mode off, confetti still falling */

  /* Snow pixels with real physics: tiny squares spawn at the top and
     fall under gravity, colliding with the pile and each other via a
     spatial hash. Unsupported pixels get reactivated so overhangs keep
     avalanching. Once enough has piled up the whole thing slides along
     the bottom wall and off, then the cycle starts over. */
  var SAND_SIM = 2;         /* height-map column width, canvas px */
  var SAND_VIS = 6;         /* visible pixel block size, canvas px */
  var SAND_SPAWN = 6;       /* flakes spawned per frame */
  var SAND_ACTIVE_MAX = 700;
  var SAND_FILL = 0.82;     /* covered fraction before the brush comes */
  var SAND_BRUSH_MS = 2600; /* brush sweep duration */
  var SAND_WAIT_MS = 2600;  /* pause before the next pour */
  var SAND_STEP = 1.5;      /* max surface change per sim column */
  var sandHeight = null;    /* surface y per sim column; sh = empty */
  var sandHeightSh = 0;
  var sandActive = [];      /* flakes still falling */
  var sandSpawnAcc = 0;
  var sandColors = ["#9fb0c2", "#7e8ea1"]; /* light-theme snow tones */
  var sandState = "idle";   /* idle | fill | brush | wait */
  var sandT0 = 0;
  var brushX = 0;
  var brushT0 = 0;
  var waitT0 = 0;
  var frameCount = 0;

  /* Snow tones derived from the theme's --paper colour so the pile
     sits subtly in the background: darker warm greys on light paper,
     muted slate on dark paper. Re-checked on theme flips. */
  function funSandHex(r, g, b) {
    function c(v) { return ("0" + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }
    return "#" + c(r) + c(g) + c(b);
  }
  function funSandPickColors() {
    var paper = getComputedStyle(document.documentElement).getPropertyValue("--paper") || "";
    var n = parseInt(paper.slice(1), 16);
    if (isNaN(n)) { return; }
    var pr = (n >> 16) & 255, pg = (n >> 8) & 255, pb = n & 255;
    var lum = (0.299 * pr + 0.587 * pg + 0.114 * pb) / 255;
    if (lum > 0.5) {
      /* light paper: two darker warm-grey shades of the paper itself */
      sandColors = [
        funSandHex(pr * 0.84 + 20, pg * 0.84 + 18, pb * 0.84 + 14),
        funSandHex(pr * 0.72 + 26, pg * 0.72 + 24, pb * 0.72 + 20)
      ];
    } else {
      /* dark paper: paper lifted toward a muted slate, not white */
      sandColors = [
        funSandHex(pr * 0.55 + 70, pg * 0.55 + 76, pb * 0.55 + 84),
        funSandHex(pr * 0.45 + 52, pg * 0.45 + 58, pb * 0.45 + 66)
      ];
    }
  }

  /* Repaint the snow the instant the light/dark theme flips. */
  if (window.MutationObserver) {
    new MutationObserver(function () { funSandPickColors(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function funSandReset() {
    sandActive = [];
    if (sandHeight) { sandHeight.fill(sandHeightSh); }
    sandSpawnAcc = 0;
    sandState = "fill";
    sandT0 = 0;
    brushX = 0;
    brushT0 = 0;
    waitT0 = 0;
  }

  function funSandRemove() {
    if (funSand) {
      funSand.style.transition = "";
      funSand.style.transform = "";
      funSand.remove();
      funSand = null;
      funSandCtx = null;
    }
    sandHeight = null;
    sandActive = [];
    funSandReset();
    sandState = "idle";
  }

  /* Raise the height-map surface locally where a flake lands; the
     flake's area is spread evenly across the sim columns it covers. */
  function funSandRaise(x, size, cols) {
    var x0 = Math.max(0, Math.floor(x / SAND_SIM));
    var x1 = Math.min(cols - 1, Math.floor((x + size - 1) / SAND_SIM));
    var n = x1 - x0 + 1;
    if (n <= 0) { return; }
    var per = (size * size) / n;
    for (var xi = x0; xi <= x1; xi++) {
      var v = sandHeight[xi] - per;
      sandHeight[xi] = v < 0 ? 0 : v;
    }
  }

  /* Relax the height map every frame: each column drifts toward a
     blend of its neighbours' average and the global mean (so the bank
     levels out evenly), then the slope between adjacent columns is
     clamped so it forms broad, gentle drifts instead of spikes. */
  function funSandSmooth(cols, sh) {
    if (!sandHeight) { return; }
    var sum = 0;
    for (var i = 0; i < cols; i++) { sum += sandHeight[i]; }
    var mean = sum / cols;
    var src = sandHeight.slice();
    for (var i = 1; i < cols - 1; i++) {
      var avg = (src[i - 1] + src[i] * 2 + src[i + 1]) * 0.25;
      var target = avg * 0.7 + mean * 0.3;
      var v = sandHeight[i] + (target - sandHeight[i]) * 0.18;
      sandHeight[i] = v < 0 ? 0 : (v > sh ? sh : v);
    }
    for (var i = 1; i < cols; i++) {
      var lo = sandHeight[i - 1] - SAND_STEP;
      var hi = sandHeight[i - 1] + SAND_STEP;
      if (sandHeight[i] > hi) { sandHeight[i] = hi; }
      else if (sandHeight[i] < lo) { sandHeight[i] = lo; }
    }
    for (var i = cols - 2; i >= 0; i--) {
      var lo = sandHeight[i + 1] - SAND_STEP;
      var hi = sandHeight[i + 1] + SAND_STEP;
      if (sandHeight[i] > hi) { sandHeight[i] = hi; }
      else if (sandHeight[i] < lo) { sandHeight[i] = lo; }
    }
  }

  /* Cannon geometry in canvas px: two cannons parked at the bottom
     corners, barrels aimed up and inward. */
  function cannonGeom(w, h) {
    var cx = Math.max(34, w * 0.08);
    var gy = h - Math.max(26, h * 0.045);
    return [
      { x: cx, y: gy, dir: 1 },
      { x: w - cx, y: gy, dir: -1 }
    ];
  }
  function cannonAngle(dir) {
    return dir === 1 ? -1.02 : Math.PI + 1.02;
  }

  /* Both cannons fire together: a big volley of confetti from each
     bottom corner, arcing up and inward. */
  function funConfettiFire(w, h, t) {
    var cannons = cannonGeom(w, h);
    for (var side = 0; side < 2; side++) {
      var c = cannons[side];
      var ang = cannonAngle(c.dir);
      /* muzzle tip, a little way up the barrel */
      var mx = c.x + Math.cos(ang) * 30;
      var my = c.y - 16 + Math.sin(ang) * 30;
      var n = 130 + ((Math.random() * 50) | 0);
      for (var i = 0; i < n; i++) {
        var spread = (Math.random() - 0.5) * 0.4;
        var a = ang + spread;
        var spd = 3.0 + Math.random() * 4.8;
        confetti.push({
          x: mx, y: my,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          w: 2 + (Math.random() < 0.4 ? 1 : 0),
          h: 3 + ((Math.random() * 3) | 0),
          color: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
          life: 1,
          decay: 0.0032 + Math.random() * 0.003,
          phase: Math.random() * Math.PI * 2
        });
      }
      cannonFlash[side] = t;
    }
    if (confetti.length > 3000) {
      confetti.splice(0, confetti.length - 3000);
    }
  }

  function funConfettiUpdate(dt, w, h, t, noFade) {
    var f = dt / 16.7;
    var time = t / 1000;
    for (var i = confetti.length - 1; i >= 0; i--) {
      var p = confetti[i];
      p.x += p.vx * f;
      p.y += p.vy * f;
      p.vy += 0.055 * f;
      p.vx *= Math.pow(0.985, f);
      p.vy *= Math.pow(0.996, f);
      /* flutter: sideways wobble so it doesn't fall like stones */
      p.x += Math.sin(time * 2.2 + p.phase) * 0.55 * f;
      /* confetti fades and dies on a timer — unless we're draining
         after fun mode ended, when it must fall until off screen */
      if (!noFade) { p.life -= p.decay * f; }
      if ((!noFade && p.life <= 0) || p.y > h + 14) {
        confetti.splice(i, 1);
      }
    }
  }

  function funDrawCannon(ctx, c, t) {
    var side = c.dir === 1 ? 0 : 1;
    var flash = t - cannonFlash[side] < 140;
    ctx.save();
    /* base: dark slab with a lighter top edge and two wheel blocks */
    ctx.fillStyle = "#23262e";
    ctx.fillRect(c.x - 13, c.y - 18, 26, 18);
    ctx.fillStyle = "#3a4150";
    ctx.fillRect(c.x - 13, c.y - 18, 26, 4);
    ctx.fillStyle = "#14171d";
    ctx.fillRect(c.x - 11, c.y - 6, 8, 6);
    ctx.fillRect(c.x + 3, c.y - 6, 8, 6);
    /* barrel, pivoted at the breech */
    ctx.translate(c.x, c.y - 16);
    ctx.rotate(cannonAngle(c.dir));
    ctx.fillStyle = "#4a5160";
    ctx.fillRect(0, -5, 24, 10);
    ctx.fillStyle = "#6b7484";
    ctx.fillRect(0, -5, 24, 3);
    ctx.fillStyle = "#2c313c";
    ctx.fillRect(22, -6, 5, 12);
    if (flash) {
      ctx.fillStyle = "#ffd75e";
      ctx.fillRect(27, -8, 9, 16);
      ctx.fillStyle = "#fff3b0";
      ctx.fillRect(29, -4, 5, 8);
    }
    ctx.restore();
  }

  function funDrawConfetti(ctx) {
    for (var i = 0; i < confetti.length; i++) {
      var p = confetti[i];
      var a = p.life < 0.35 ? p.life / 0.35 : 1;
      ctx.globalAlpha = a < 0 ? 0 : a;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
    ctx.globalAlpha = 1;
  }

  function funResize() {
    [funSpark, funSand].forEach(function (cv) {
      if (!cv) { return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = window.innerWidth, h = window.innerHeight;
      /* Chunky pixels for the pixel-art look. */
      var scale = 0.3;
      funScale = scale * dpr;
      cv.width = Math.max(2, Math.round(w * funScale));
      cv.height = Math.max(2, Math.round(h * funScale));
      cv.style.width = w + "px";
      cv.style.height = h + "px";
    });
  }

  function funDraw(t) {
    if (!funSparkCtx) { return; }
    var ctx = funSparkCtx;
    var w = funSpark.width, h = funSpark.height;
    var time = t / 1000;
    var dt = Math.min(50, t - (funLastT || t));
    funLastT = t;

    /* Drain mode: fun mode is off but confetti is still falling.
       Only update + draw confetti; when it's all off screen, remove
       the canvas and stop the loop. */
    if (confettiOnly) {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      funConfettiUpdate(dt, w, h, t, true);
      funDrawConfetti(ctx);
      if (confetti.length === 0) {
        confettiOnly = false;
        if (funSpark) { funSpark.remove(); funSpark = null; funSparkCtx = null; }
        if (funRaf) { cancelAnimationFrame(funRaf); funRaf = null; }
        return;
      }
      funRaf = requestAnimationFrame(funDraw);
      return;
    }

    /* Cursor speed feeds an energy value that decays — fast movement
       makes the sparkles bigger and brighter for a moment. */
    var dx = funPointer.x - funPointer.px;
    var dy = funPointer.y - funPointer.py;
    if (funPointer.x >= 0) {
      funPointer.energy = Math.min(1, funPointer.energy + Math.hypot(dx, dy) / 180);
    }
    funPointer.px = funPointer.x;
    funPointer.py = funPointer.y;
    funPointer.energy *= 0.94;

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);

    for (var i = funParticles.length - 1; i >= 0; i--) {
      var p = funParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.life -= p.decay;
      if (p.life <= 0 || p.x < -4 || p.y < -4 || p.x > w + 4 || p.y > h + 4) {
        funParticles.splice(i, 1);
        continue;
      }
      var pa = p.life;
      var boost = 0.65 + funPointer.energy * 0.6;
      ctx.fillStyle = "hsla(" + ((p.hue + time * 60) % 360) + ",95%," +
        Math.round(52 + pa * 26) + "%," + Math.min(1, pa * boost) + ")";
      var s = p.size * (0.5 + pa * 0.8) * (1 + funPointer.energy * 0.9);
      ctx.fillRect(p.x - s, p.y, s * 2 + 1, 1);
      ctx.fillRect(p.x, p.y - s, 1, s * 2 + 1);
    }

    /* One big volley from both cannons when fun mode switches on. */
    funConfettiUpdate(dt, w, h, t);
    var cannons = cannonGeom(w, h);
    funDrawCannon(ctx, cannons[0], t);
    funDrawCannon(ctx, cannons[1], t);
    funDrawConfetti(ctx);

    /* Snow pixels on the canvas behind the content. */
    frameCount++;
    if (frameCount % 60 === 0) { funSandPickColors(); }
    if (funSandCtx && sandState !== "idle") {
      var sctx = funSandCtx;
      var sw = funSand.width, sh = funSand.height;
      var VIS = SAND_VIS;
      var cols = Math.max(1, Math.floor(sw / SAND_SIM));
      if (!sandHeight || sandHeight.length !== cols) {
        sandHeight = new Float64Array(cols);
        sandHeight.fill(sh);
        sandHeightSh = sh;
      }

      if (sandState === "fill" || sandState === "brush") {
        if (sandState === "fill") {
          if (!sandT0) { sandT0 = t; }
          /* spawn independent flakes at random x along the top */
          sandSpawnAcc += SAND_SPAWN;
          while (sandSpawnAcc >= 1 && sandActive.length < SAND_ACTIVE_MAX) {
            sandSpawnAcc -= 1;
            /* aim flakes at the least-covered columns so the bank
               levels out evenly instead of piling on one side */
            var spawnCol = (Math.random() * cols) | 0;
            var highest = -1;
            for (var s = 0; s < 3; s++) {
              var cc = (Math.random() * cols) | 0;
              if (sandHeight[cc] > highest) { highest = sandHeight[cc]; spawnCol = cc; }
            }
            sandActive.push({
              x: Math.min(sw - VIS - 2, Math.max(0, spawnCol * SAND_SIM + Math.random() * SAND_SIM - VIS / 2)),
              y: -VIS - 2,
              spd: 1.5 + Math.random() * 1.9,
              vx: (Math.random() - 0.5) * 0.4,
              shade: Math.random() < 0.5 ? 0 : 1
            });
          }
        } else {
          /* brush sweep: shave the fine height map in its wake and
             fling debris ahead so snow visibly heaps before the
             bristles */
          brushX += (sw + 140) / (SAND_BRUSH_MS / 16.7);
          var clearCol = Math.floor((brushX - 26) / SAND_SIM);
          for (var xi = 0; xi < cols && xi < clearCol; xi++) {
            if (sandHeight[xi] < sh) {
              sandHeight[xi] = Math.min(sh, sandHeight[xi] + 8);
            }
          }
          for (var d = 0; d < 4 && sandActive.length < SAND_ACTIVE_MAX + 400; d++) {
            var dx = brushX + 30 + Math.random() * 55;
            var dc = Math.min(cols - 1, Math.max(0, Math.floor(dx / SAND_SIM)));
            if (sandHeight[dc] < sh - 8) {
              sandActive.push({
                x: dc * SAND_SIM + Math.random() * SAND_SIM,
                y: sandHeight[dc] - VIS - Math.random() * 20,
                spd: 0.8 + Math.random(),
                vx: 2.5 + Math.random() * 2.5,
                shade: Math.random() < 0.5 ? 0 : 1,
                push: true
              });
            }
          }
          if (brushX > sw + 70) {
            /* nothing lingers after the brush exits */
            sandHeight.fill(sh);
            sandState = "wait";
            waitT0 = t;
          }
        }
        /* falling flakes: constant speed + tiny drift; a flake that
           reaches the surface raises the height map locally */
        for (var i = sandActive.length - 1; i >= 0; i--) {
          var p = sandActive[i];
          p.y += p.spd;
          p.x += p.vx;
          p.vx *= p.push ? 0.99 : 0.94;
          if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx) * 0.5; }
          if (p.x > sw - VIS) { p.x = sw - VIS; p.vx = -Math.abs(p.vx) * 0.5; }
          var col = Math.min(cols - 1, Math.max(0, Math.floor((p.x + VIS / 2) / SAND_SIM)));
          if (p.y + VIS >= sandHeight[col]) {
            funSandRaise(p.x, VIS, cols);
            sandActive.splice(i, 1);
          }
        }
        /* relax + slope-limit the surface every frame so it evolves
           smoothly instead of jumping in steps */
        funSandSmooth(cols, sh);
        /* bank nearly full? send in the brush */
        if (sandState === "fill" && frameCount % 30 === 0) {
          var covered = 0;
          for (var ci = 0; ci < cols; ci++) { covered += sh - sandHeight[ci]; }
          if (covered * SAND_SIM > sw * sh * SAND_FILL) {
            sandState = "brush";
            brushX = -70;
            brushT0 = t;
          }
        }
      } else if (sandState === "wait") {
        if (t - waitT0 > SAND_WAIT_MS) { funSandReset(); }
      }

      /* render: several sim columns merge into one chunky pixel — the
         block's surface is the average of its columns, quantized to
         the visible pixel size for a stepped pixel-art edge */
      sctx.clearRect(0, 0, sw, sh);
      var perBlock = Math.max(1, Math.round(VIS / SAND_SIM));
      for (var bx = 0; bx * perBlock < cols; bx++) {
        var c0 = bx * perBlock;
        var c1 = Math.min(cols, c0 + perBlock);
        var sum = 0;
        for (var ci = c0; ci < c1; ci++) { sum += sandHeight[ci]; }
        var surf = sum / (c1 - c0);
        if (surf >= sh - 0.5) { continue; }
        var top = Math.floor(surf / VIS) * VIS;
        var px = c0 * SAND_SIM;
        var pw = (c1 - c0) * SAND_SIM;
        sctx.fillStyle = sandColors[0];
        sctx.fillRect(px, top, pw, sh - top);
        sctx.fillStyle = sandColors[1];
        sctx.fillRect(px, top, pw, Math.min(VIS, sh - top));
      }
      /* falling flakes: crisp squares at the visible pixel size */
      for (var i = 0; i < sandActive.length; i++) {
        var p = sandActive[i];
        sctx.fillStyle = sandColors[p.shade];
        sctx.fillRect(p.x, p.y, VIS, VIS);
      }
      /* the retro brush: a tall pixel-art brush spanning most of the
         screen — turned wooden handle with knob and grain, a riveted
         metal ferrule, then a wide face of staggered bristle strands
         sweeping the whole pile */
      if (sandState === "brush") {
        var bx = brushX;
        var bristleTop = sh * 0.2;
        /* handle: dark outline, wood body, highlight edge, knob cap */
        sctx.fillStyle = "#4a3826";
        sctx.fillRect(bx - 4, 0, 9, bristleTop + 2);
        sctx.fillStyle = "#6b5138";
        sctx.fillRect(bx - 3, 0, 6, bristleTop);
        sctx.fillStyle = "#3a2c1d";
        sctx.fillRect(bx + 4, 0, 2, bristleTop);
        sctx.fillStyle = "#8a6c48";
        sctx.fillRect(bx - 3, 0, 2, bristleTop);
        /* knob cap on the hanging end */
        sctx.fillStyle = "#5a452e";
        sctx.fillRect(bx - 3, 0, 7, 3);
        sctx.fillStyle = "#96754e";
        sctx.fillRect(bx - 2, 1, 2, 1);
        /* wood grain dashes */
        sctx.fillStyle = "rgba(0,0,0,0.22)";
        sctx.fillRect(bx - 1, 8, 1, 3);
        sctx.fillRect(bx + 1, 24, 1, 4);
        sctx.fillRect(bx - 2, 38, 1, 3);
        sctx.fillRect(bx, 52, 1, 3);
        /* ferrule: brushed-metal band with highlight, shade, ridges
           and two rivets */
        sctx.fillStyle = "#7d8a99";
        sctx.fillRect(bx - 5, bristleTop, 11, 9);
        sctx.fillStyle = "#aab6c4";
        sctx.fillRect(bx - 4, bristleTop + 1, 3, 3);
        sctx.fillStyle = "#5d6a7a";
        sctx.fillRect(bx - 5, bristleTop + 7, 11, 2);
        sctx.fillStyle = "#3c4652";
        sctx.fillRect(bx - 4, bristleTop + 4, 1, 1);
        sctx.fillRect(bx + 3, bristleTop + 4, 1, 1);
        /* bristle strands: 2px-wide tufts, staggered heights, two
           snow tones, darker tips and a shadow edge on each */
        var tuftFrac = [0.74, 0.62, 0.8, 0.56, 0.7, 0.64, 0.78, 0.58,
                        0.72, 0.82, 0.6, 0.76, 0.54, 0.68, 0.79, 0.57];
        for (var ti = 0; ti < tuftFrac.length; ti++) {
          var tx = bx - 24 + ti * 3;
          var th = sh * tuftFrac[ti];
          var ty = sh - th;
          sctx.fillStyle = ti % 2 ? sandColors[1] : sandColors[0];
          sctx.fillRect(tx, ty, 2, th - 3);
          sctx.fillStyle = "rgba(0,0,0,0.28)";
          sctx.fillRect(tx, sh - 3, 2, 3);   /* dark bristle tips */
          sctx.fillRect(tx + 1, ty, 1, th - 3);
        }
        /* shadow line where bristles meet the snow */
        sctx.fillStyle = "rgba(0,0,0,0.15)";
        sctx.fillRect(bx - 25, sh - 2, 52, 2);
      }
    }

    funRaf = requestAnimationFrame(funDraw);
  }

  function funStartAnim() {
    confettiOnly = false;
    /* No snow canvas: fun mode is confetti cannons only. */
    if (!funSpark) {
      funSpark = document.createElement("canvas");
      funSpark.id = "fun-spark";
      funSpark.setAttribute("aria-hidden", "true");
      document.body.appendChild(funSpark);
      funSparkCtx = funSpark.getContext("2d");
    }
    funResize();
    window.addEventListener("resize", funResize);
    if (!funRaf) { funRaf = requestAnimationFrame(funDraw); }
    funConfettiFire(funSpark.width, funSpark.height, performance.now());
  }

  function funStopAnim() {
    window.removeEventListener("resize", funResize);
    funSandRemove();
    funLastT = 0;
    funPointer.x = -1;
    funPointer.y = -1;
    funPointer.px = -1;
    funPointer.py = -1;
    funPointer.energy = 0;
    funParticles.length = 0;
    lastSX = lastSY = -1;
    if (confetti.length > 0 && funSparkCtx) {
      /* keep the overlay canvas alive just for the falling confetti */
      confettiOnly = true;
      if (funRaf) { cancelAnimationFrame(funRaf); funRaf = null; }
      funRaf = requestAnimationFrame(funDraw);
      return;
    }
    confetti.length = 0;
    confettiOnly = false;
    if (funRaf) { cancelAnimationFrame(funRaf); funRaf = null; }
    if (funSpark) { funSpark.remove(); funSpark = null; funSparkCtx = null; }
  }

  document.addEventListener("pointermove", function (e) {
    funPointer.x = e.clientX;
    funPointer.y = e.clientY;
    if (!funSpark) { lastSX = lastSY = -1; return; }
    if (confettiOnly) { lastSX = lastSY = -1; return; }
    if (lastSX >= 0) {
      var sp = Math.hypot(e.clientX - lastSX, e.clientY - lastSY);
      var n = Math.min(7, Math.floor(sp / 22) + 1);
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2;
        var v = (0.5 + Math.random() * 2.2) * funScale;
        funParticles.push({
          x: e.clientX * funScale,
          y: e.clientY * funScale,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 0.5 * funScale,
          life: 1,
          decay: 0.012 + Math.random() * 0.025,
          size: 1 + Math.random() * 2,
          hue: Math.random() * 360
        });
      }
      if (funParticles.length > 320) {
        funParticles.splice(0, funParticles.length - 320);
      }
    }
    lastSX = e.clientX;
    lastSY = e.clientY;
  }, { passive: true });

  document.addEventListener("visibilitychange", function () {
    if (!document.documentElement.dataset.fun) { return; }
    if (document.hidden) {
      if (funRaf) { cancelAnimationFrame(funRaf); funRaf = null; }
    } else if (!funRaf) {
      funRaf = requestAnimationFrame(funDraw);
    }
  });

  function syncFunToggle() {
    var on = document.documentElement.dataset.fun === "true";
    funToggle.textContent = on ? "✺ fun!" : "✺ fun";
    funToggle.setAttribute("aria-pressed", on ? "true" : "false");
  }

  funToggle.addEventListener("click", function () {
    var on = document.documentElement.dataset.fun === "true";
    if (on) {
      delete document.documentElement.dataset.fun;
      try { localStorage.removeItem("fun"); } catch (e) { /* private mode etc. */ }
      funStopAnim();
    } else {
      document.documentElement.dataset.fun = "true";
      try { localStorage.setItem("fun", "true"); } catch (e) { /* private mode etc. */ }
      funStartAnim();
    }
    syncFunToggle();
  });

  syncFunToggle();
  document.body.appendChild(funToggle);
  if (document.documentElement.dataset.fun === "true") {
    funStartAnim();
  }

  /* Hover previews for links — after The Pond and gwern.net.
     Post links show title, meta and summary; links to the site's own
     pages show the page name. External links show nothing. */
  var preview = null;
  var previewTimer = null;

  var PAGE_NAMES = {
    "index.html": "Home",
    "about.html": "About",
    "writing.html": "Writing",
    "projects.html": "Projects",
    "links.html": "Links"
  };

  function findPost(file) {
    for (var i = 0; i < POSTS.length; i++) {
      if (POSTS[i].file === file) { return POSTS[i]; }
    }
    return null;
  }

  function previewTarget(a) {
    var raw = a.getAttribute("href") || "";
    if (raw.indexOf("post.html") !== -1) {
      var m = raw.match(/[?&]p=([^&]+)/);
      var file = m ? decodeURIComponent(m[1]) : "";
      var post = file ? findPost(file) : null;
      return post ? { post: post } : null;
    }
    var page = raw.replace(/^\.\//, "").split("#")[0].split("?")[0];
    if (PAGE_NAMES[page]) { return { page: PAGE_NAMES[page] }; }
    return null;
  }

  function showPreview(target, anchor) {
    if (!preview) {
      preview = document.createElement("div");
      preview.className = "link-preview";
      document.body.appendChild(preview);
    }
    preview.textContent = "";
    if (target.post) {
      var post = target.post;
      preview.appendChild(make("strong", null, post.title));
      var metaBits = [post.kind, post.topic, post.date].filter(Boolean);
      if (metaBits.length) {
        preview.appendChild(make("p", "lp-meta", metaBits.join(" · ")));
      }
      if (post.blurb) {
        preview.appendChild(make("p", "lp-blurb", post.blurb));
      }
    } else {
      preview.appendChild(make("strong", null, target.page));
      preview.appendChild(make("p", "lp-meta", "a page on this site"));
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

  function anchorOf(e) {
    return e.target && e.target.closest ? e.target.closest("a") : null;
  }

  document.addEventListener("mouseover", function (e) {
    var a = anchorOf(e);
    var target = a ? previewTarget(a) : null;
    clearTimeout(previewTimer);
    if (!target) { hidePreview(); return; }
    previewTimer = setTimeout(function () { showPreview(target, a); }, 180);
  });

  document.addEventListener("mouseout", function (e) {
    var a = anchorOf(e);
    if (a && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("a") === a)) {
      clearTimeout(previewTimer);
      hidePreview();
    }
  });

  window.addEventListener("scroll", function () {
    clearTimeout(previewTimer);
    hidePreview();
  }, { passive: true });
})();
