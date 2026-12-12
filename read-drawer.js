/* Explore + Read (Dec 7 2026). The written side of each 3D design, beside the world (desktop drawer) or one tap away (phone switch).
   Runs on the four 3D homes: Studio's index.html (look "history") and the three world pages (worlds/*.html, which load it after
   look.js and folio.js). What the drawer shows follows what is in view:
     the home / overview  -> the written portfolio (Studio: index.html?read=1; a world: worlds/read.html?k=<look>)
     a featured project   -> that project's own page in read mode (paper-grader.html?read=1#screen, slot.html?read=1, ...)
   The words are always the site's own pages; nothing here writes any. Flying to another island while it is open swaps it;
   closing it leaves the world where it was. read-drawer.css dresses it per design. Pages inside the drawer call back here
   (RWRead.go / see3d / home) to fly the world or close the drawer. */
(function () {
  "use strict";
  if (window.top !== window) return;                          // a page shown inside the drawer never gets its own
  var root = document.documentElement, L = window.RWLook, PLACES = window.LOOK_PLACES;
  if (!PLACES || root.classList.contains("rw-read")) return;
  var K = L ? L.key : null;
  if (!K) {                                                   // Studio: only its own home, the gallery
    if (root.getAttribute("data-look") !== "history" || !document.getElementById("studio-gallery-template")) return;   // look-history.js stamps the gallery from it
    K = "history";
  }
  var STUDIO = K === "history", WASH = K === "wash";
  var SITE = new URL(STUDIO ? "./" : "../", location.href).href;
  var phone = matchMedia("(max-width: 760px)");
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function store(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  function stored(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  root.classList.add("rw-drawer");
  if (STUDIO) root.setAttribute("data-rw", "history");
  root.classList.add("rw-beside");                            // every design now narrows beside the drawer (wash too, since round 2)

  /* ---- where the world is ---- */
  function place() {
    if (L) return L.place();
    var m = /^#exhibit-(\w+)/.exec(location.hash);
    for (var i = 0; m && i < PLACES.length; i++) if (PLACES[i][0] === m[1]) return { p: i };
    return { home: true };
  }
  function srcFor(pl, hash) {
    if (pl.home) return (STUDIO ? SITE + "index.html?read=1" : SITE + "worlds/read.html?k=" + K) + (hash ? "#" + hash : "");
    var row = PLACES[pl.p], page = row[1].split("#")[0];
    return SITE + page + "?read=1" + (pl.p === 0 ? "#" + row[1].split("#")[1] : "");   // Paper Pro is the second part of its page
  }
  function key(pl) { return pl.home ? "home" : "p" + pl.p; }

  /* ---- the parts ---- */
  var tab = document.createElement("button");
  tab.type = "button"; tab.id = "rw-tab";
  tab.setAttribute("aria-controls", "rw-drawer"); tab.setAttribute("aria-expanded", "false");
  tab.innerHTML = '<span class="rw-tab-mark" aria-hidden="true"></span><span class="rw-tab-word">Read</span><span class="rw-tab-sub">full write-up</span>';
  tab.title = "Read the full write-up beside the 3D";

  var dr = document.createElement("aside");
  dr.id = "rw-drawer"; dr.setAttribute("aria-label", "Write-up"); dr.setAttribute("aria-hidden", "true");
  dr.innerHTML = '<div class="rw-dhead"><span class="rw-dkick">Read</span><span class="rw-dtitle" tabindex="-1"></span>' +
    '<a class="rw-dpage" target="_blank" rel="noopener">Open as a page ↗</a><button type="button" class="rw-dclose" aria-label="Close the write-up">Close ✕</button></div>' +
    '<div class="rw-dbody"><div class="rw-dwait" aria-hidden="true"><i></i></div></div>';
  var title = $(".rw-dtitle", dr), pageLink = $(".rw-dpage", dr), body = $(".rw-dbody", dr), frame = null;

  var sw = document.createElement("div");
  sw.id = "rw-switch";
  sw.innerHTML = '<div class="rw-seg" role="group" aria-label="Explore the 3D or read the write-up">' +
    '<button type="button" data-v="explore" aria-pressed="true">Explore</button><button type="button" data-v="read" aria-pressed="false">Read</button></div>';

  /* ---- the frame ---- */
  var shown = null;                                          // the address the frame shows (or will, once opened)
  var held = null;                                           // an explicit ask ("All projects") until the world moves
  function want() { var pl = place(); return held && held.at === key(pl) ? held.src : srcFor(pl); }
  function show(src) {
    if (!frame) {
      frame = document.createElement("iframe");
      frame.title = "Write-up";
      if (STUDIO) frame.allowFullscreen = true;
      frame.addEventListener("load", loaded);
      dr.classList.add("rw-loading");
      frame.src = src;
      body.appendChild(frame);
    } else if (src !== shown) {
      var a = shown ? shown.split("#")[0] : "", b = src.split("#")[0];
      if (a !== b) dr.classList.add("rw-loading");
      try { frame.contentWindow.location.replace(src); } catch (e) { frame.src = src; }   // no extra history entry
    }
    shown = src;
    var plain = new URL(src); plain.searchParams.delete("read"); plain.searchParams.delete("k");
    pageLink.href = /worlds\/read\.html$/.test(plain.pathname) ? SITE + "index.html" : plain.href;
    pageLink.hidden = /worlds\/read\.html$/.test(plain.pathname) || /index\.html$/.test(plain.pathname);
  }
  function loaded() {
    dr.classList.remove("rw-loading");
    named(0);
  }
  function named(n) {                                        // the written portfolio builds itself after load: look again for a moment
    var d = null; try { d = frame.contentDocument; } catch (e) {}
    var h = d && (d.querySelector(".case-head h1") || d.querySelector("#rw-h1") || d.querySelector("h1"));
    title.textContent = h ? h.textContent.replace(/\s+/g, " ").trim() : "";
    if (!h && d && n < 30) setTimeout(function () { named(n + 1); }, 150);
  }

  /* ---- open, close ---- */
  /* Desktop (round 2, Dec 7): the drawer pushes the world in instead of covering it. One clock drives both: each frame the drawer
     slides by the same pixels the page gives up on its right (--rw-push), and the 3D re-fits to the space left at that frame's size
     (the scenes watch their box; a resize event goes out for the ones that watch the window). Per-frame resize, not a CSS-scaled
     canvas, because every frame then has the right aspect and framing: nothing stretches and nothing jumps at the end. */
  var opened = false, push = 0, anim = 0, seq = 0, SLIDE = 420;
  function isOpen() { return opened; }
  function wide() { return !phone.matches; }
  function drawerW() { return dr.offsetWidth || 0; }
  var anchor = STUDIO ? function () { return $(".studio-gallery-room"); } : function () { return null; };
  function setPush(px) {
    var w = drawerW(), a = anchor(), y0 = a && a.getBoundingClientRect().top;
    push = Math.max(0, Math.min(w, px));
    root.style.setProperty("--rw-push", push.toFixed(2) + "px");
    root.classList.toggle("rw-pushed", push > 0);
    dr.style.transform = "translateX(" + (w - push).toFixed(2) + "px)";
    if (a) { var dy = a.getBoundingClientRect().top - y0; if (Math.abs(dy) > .5) scrollBy({ top: dy, behavior: "instant" }); }   // Studio's text above the room re-wraps narrower: the room stays put on screen
    relay();
  }
  function relay() { var e = new Event("resize"); e.rwPush = true; dispatchEvent(e); }   // scenes that size to the window re-fit
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function slide(to, instant, done) {
    var me = anim = ++seq, w = drawerW(), from = push, goal = to ? w : 0;
    if (instant || still.matches || Math.abs(goal - from) < 1) { anim = 0; setPush(goal); if (done) done(); return; }
    var t0 = performance.now(), span = SLIDE * Math.abs(goal - from) / Math.max(1, w);
    // each step lands between frames (a task after the paint), so every scene's own frame code, whichever order it runs in,
    // reads the new size for the frame that shows it
    (function step() {
      if (me !== anim) return;
      var t = Math.min(1, (performance.now() - t0) / span);
      setPush(from + (goal - from) * ease(t));
      if (t < 1) requestAnimationFrame(function () { setTimeout(step, 0); });
      else { anim = 0; if (done) done(); }
    })();
  }
  function open(opts) {
    opts = opts || {};
    if (opts.hash != null) held = { at: key(place()), src: srcFor({ home: true }, opts.hash) };
    function fill() {
      show(want());
      if (opts.hash && frame) try { var t = frame.contentDocument && frame.contentDocument.getElementById(opts.hash); if (t) t.scrollIntoView({ block: "start" }); } catch (e) {}
    }
    var was = opened, sliding = wide() && !opts.instant && !still.matches && (!was || push < drawerW());
    if (sliding && (!frame || want() !== shown)) dr.classList.add("rw-loading");   // the page loads once the slide is done, so it never stalls it
    else fill();
    opened = true;
    root.classList.add("rw-open");
    dr.setAttribute("aria-hidden", "false");
    tab.setAttribute("aria-expanded", "true");
    sync();
    store("rw-read", "1");
    try { localStorage.setItem("rw-read-seen", "1"); } catch (e) {}
    root.classList.remove("rw-cue");
    if (!opts.quiet) setTimeout(function () { (phone.matches ? $('button[data-v="read"]', sw) : title).focus({ preventScroll: true }); }, 30);
    if (sliding) slide(1, false, function () { if (opened) fill(); });
    else if (wide()) slide(1, true);
    else nudge();
  }
  function close(opts) {
    if (!isOpen()) return;
    opened = false;
    if (STUDIO && frame && frame.contentDocument) {
      $$("video", frame.contentDocument).forEach(function (v) { v.pause(); });
    }
    dr.setAttribute("aria-hidden", "true");
    tab.setAttribute("aria-expanded", "false");
    sync();
    store("rw-read", null);
    var quiet = opts && opts.quiet;
    function gone() { if (!opened) root.classList.remove("rw-open"); if (!quiet && wide()) tab.focus({ preventScroll: true }); }
    if (wide()) slide(0, false, gone);
    else { root.classList.remove("rw-open"); if (!quiet) $('button[data-v="explore"]', sw).focus({ preventScroll: true }); nudge(); }
  }
  function sync() {
    var o = isOpen();
    $$("button", sw).forEach(function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-v") === "read") === o)); });
  }
  function nudge() { setTimeout(relay, 0); }
  function fit() {                                           // the window changed size, or crossed into / out of phone width
    if (!wide()) { anim = 0; push = 0; root.style.removeProperty("--rw-push"); root.classList.remove("rw-pushed"); dr.style.transform = ""; return; }
    if (anim) return;
    if (opened) setPush(drawerW()); else if (push) setPush(0); else dr.style.transform = "translateX(" + drawerW() + "px)";
  }
  addEventListener("resize", function (e) { if (!e.rwPush) fit(); });
  if (phone.addEventListener) phone.addEventListener("change", function () { fit(); relay(); });

  tab.addEventListener("click", function () { open(); });
  tab.addEventListener("pointerenter", function () { if (!frame) warm(); });
  $(".rw-dclose", dr).addEventListener("click", function () { close(); });
  sw.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button[data-v]");
    if (!b) return;
    if (b.getAttribute("data-v") === "read") open(); else close();
  });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen() && !phone.matches && dr.contains(document.activeElement)) { e.preventDefault(); close(); }
  });
  function warm() { var l = document.createElement("link"); l.rel = "prefetch"; l.href = want().split("#")[0]; document.head.appendChild(l); }

  /* ---- follow the world ---- */
  var last = key(place()), timer = 0;
  function moved() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var k = key(place());
      if (k === last) return;
      last = k; held = null;
      if (isOpen()) show(want());
    }, 60);
  }
  ["pushState", "replaceState"].forEach(function (n) {
    var f = history[n];
    history[n] = function () { var r = f.apply(this, arguments); moved(); return r; };
  });
  addEventListener("hashchange", moved);
  addEventListener("popstate", moved);
  new MutationObserver(moved).observe(root, { attributes: true, attributeFilter: ["class"] });
  if ($("#story")) new MutationObserver(moved).observe($("#story"), { attributes: true, attributeFilter: ["hidden"] });

  /* ---- what the pages in the drawer ask for ---- */
  function go(p) {                                           // fly the world to featured project p
    if (key(place()) === "p" + p) return;
    if (STUDIO) { location.hash = "#exhibit-" + PLACES[p][0]; return; }
    var to = L.url(K, { p: p });
    if (WASH) { location.hash = to.split("#")[1]; return; }
    var b = root.classList.contains("world-atlas") && $$("#atlasLabels button")[p];
    if (b) b.click(); else location.href = to;               // from an island: the world's own address for that island
  }
  window.RWRead = {
    open: open, close: close, go: go,
    see3d: function (p) { if (p != null) go(p); close(); },
    home: function (hash) {                                  // Studio's section names; the worlds' portfolio calls them rw-<name>
      hash = hash || "";
      if (!STUDIO && /^(work|how|featured)$/.test(hash)) hash = "rw-" + hash;
      open({ hash: hash, quiet: true });
    },
    isOpen: isOpen
  };

  /* the bar's "All projects" / "Projects" (worlds) and Studio's own "Projects" / "How I work" open the written portfolio there */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href], button#rw-projects');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var to = null;
    if (a.id === "rw-projects" || a.getAttribute("data-rw-work") != null) to = "rw-work";
    else if (STUDIO && a.closest("header.topbar")) {
      var h = a.getAttribute("href") || "";
      if (/^(index\.html)?#work$/.test(h)) to = "work"; else if (/^(index\.html)?#how$/.test(h)) to = "how";
    }
    if (to == null) return;
    e.preventDefault(); e.stopImmediatePropagation();
    open({ hash: to });
  }, true);

  /* ---- put it on the page ---- */
  function mount() {
    var host = WASH ? root : document.body;                  // wash: the body becomes the painting's box beside the drawer, so the drawer lives outside it
    host.appendChild(tab);
    host.appendChild(dr);
    host.appendChild(sw);
    fit();
    if (stored("rw-read") === "1") open({ quiet: true, instant: true });   // a new page (island to island) starts pushed: no slide on arrival
    else {
      var seen = null; try { seen = localStorage.getItem("rw-read-seen"); } catch (e) {}
      if (!seen && !still.matches) root.classList.add("rw-cue");
    }
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
