/* The portfolio around each 3D world (Dec 7 2026, the four-design merge; Explore + Read the same day).
   Each world page (felt-isles, ink-isles, ink-and-wash) loads ../look.js with data-world="<key>", then this file, then
   ../read-drawer.js. On a world page this file puts the Style picker in the world's own top bar (look.js builds it:
   RWLook.mount) and points the bar's "All projects" at the written portfolio (read-drawer.js opens it beside the world).
   On worlds/read.html (html.rw-readpage, the page the drawer shows on a world's home) it builds the full portfolio: intro, the
   six featured projects (each one flies the world beside it to that island / landmark), the other projects, how I work,
   contact. The words are read from the Studio home (../index.html) at load, so every design says exactly the same thing; only
   the dress (folio.css) differs. Nothing here changes the worlds' own scenes or lessons. */
(function () {
  var L = window.RWLook;
  if (!L) return;
  var K = L.key, root = document.documentElement, SITE = new URL("../", location.href).href, WASH = K === "wash";
  var PAGE = root.classList.contains("rw-readpage");     // worlds/read.html: the portfolio itself, shown in the drawer
  root.classList.add(PAGE ? "rw-home" : "rw-world");
  root.setAttribute("data-rw", K);
  function host() { try { return window.parent !== window && window.parent.RWRead || null; } catch (e) { return null; } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function isHome() { return PAGE || (WASH ? !!($("#story") && $("#story").hidden) : root.classList.contains("world-atlas")); }
  function header() { return WASH ? $("body > header") : $("main > header"); }

  /* home or lesson: html.rw-home shows the portfolio; html.rw-scrolled once the reader is past the top of the world */
  function sync() {
    var h = isHome();
    root.classList.toggle("rw-home", h);
    root.classList.toggle("rw-scrolled", h && (window.scrollY || 0) > 40);
  }
  addEventListener("scroll", function () { root.classList.toggle("rw-scrolled", isHome() && (window.scrollY || 0) > 40); }, { passive: true });

  function toWork(e) {                                 // the written portfolio's projects, in the drawer beside the world
    if (e) e.preventDefault();
    if (window.RWRead) window.RWRead.open({ hash: "rw-work" });
  }

  function chrome() {
    var hd = header();
    if (!hd || $(".look-pick", hd)) return;
    if (WASH) {
      var pj = document.createElement("button");
      pj.type = "button"; pj.id = "rw-projects"; pj.textContent = "Projects";
      pj.addEventListener("click", toWork);
      hd.insertBefore(pj, $("#motion", hd));
      L.mount(hd, $("#menu", hd), "world");
    } else {
      var all = $('a[href="../"]', hd);
      if (all) { all.setAttribute("href", "#rw-work"); all.setAttribute("data-rw-work", ""); all.textContent = "All projects"; all.addEventListener("click", toWork); }
      L.mount(hd, null, "world");
    }
  }

  /* ---- the portfolio ---- */
  function abs(u) { return /^(https?:|mailto:|#)/.test(u) ? u : SITE + u; }
  function tidy(el) {                                 // Studio's markup, minus its look-only parts, with addresses made site-absolute
    var c = el.cloneNode(true);
    $$(".hx-x", c).forEach(function (x) { x.remove(); });
    $$("[style]", c).forEach(function (x) { x.removeAttribute("style"); });
    $$("a[href]", c).forEach(function (a) { a.setAttribute("href", abs(a.getAttribute("href"))); });
    $$("img[src]", c).forEach(function (i) { i.setAttribute("src", abs(i.getAttribute("src"))); });
    return c;
  }
  function inner(el) { return el ? tidy(el).innerHTML : ""; }
  function twin(src) { return K === "yarn" ? src : src.replace(/(film-[a-z0-9-]+)\.(jpg|mp4)$/, "$1-" + K + ".$2"); }
  function route(i) { return L.url(K, { p: i }); }
  function openProject(i, e) {                        // the world beside flies to the island / landmark (the drawer follows it)
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button)) return;
    var P = host();
    if (e) e.preventDefault();
    if (P) P.go(i); else window.top.location.href = route(i);
  }

  function build(d) {
    var hero = $(".hero-one", d), out = [], i;
    if (!hero) throw new Error("Studio home has no .hero-one");
    var film = $(".hero-film", hero), vid = film && $("video", film), src = vid && $("source", vid);
    out.push('<div class="rw-nav" role="navigation" aria-label="Portfolio"><span class="rw-me">Ryan Wisth</span>' +
      '<a href="#rw-work">Projects</a><a href="#rw-how">How I work</a><a href="https://github.com/ryanwisth">GitHub</a><a href="mailto:ryanwisth@gmail.com">Email</a></div>');
    /* 1. intro */
    out.push('<div role="region" class="rw-intro" aria-labelledby="rw-h1"><div class="rw-intro-text">' +
      '<p class="rw-who">' + inner($(".hero-who", hero)) + "</p>" +
      '<h2 id="rw-h1" class="rw-big">' + inner($("h1", hero)) + "</h2>" +
      '<p class="rw-sub">' + inner($(".hero-sub", hero)) + "</p>" +
      '<p class="rw-mail">' + inner($(".hero-mail", hero)) + "</p>" +
      '<p class="rw-ctas">' + inner($(".hero-ctas", hero)).replace('href="#featured"', 'href="#rw-featured"') + "</p></div>" +
      (vid && src ? '<figure class="rw-film"><span class="rw-frame"><video controls muted playsinline preload="none" width="960" height="540" poster="' +
        abs(twin(vid.getAttribute("poster") || "img/film-index.jpg")) + '" aria-label="' + (vid.getAttribute("aria-label") || "") + '"><source src="' + abs(twin(src.getAttribute("src"))) +
        '" type="video/mp4"></video></span><figcaption>' + inner($(".film-cap", film)) + "</figcaption>" +
        ($(".film-script", film) ? '<details class="rw-script">' + inner($(".film-script", film)).replace(/ id="[^"]*"/g, "") + "</details>" : "") + "</figure>" : "") +
      "</div>");
    /* 2. the six featured, in LOOK_PLACES order (the Studio home lists them in the same order) */
    var fh = $("#featured", d), cards = $$(".leads .card.lead", d);
    out.push('<div role="region" class="rw-featured" id="rw-featured" aria-labelledby="rw-feat-h"><div class="rw-head"><p class="rw-kick">' + inner($(".kick", fh)) +
      '</p><h2 id="rw-feat-h">' + inner($("h2", fh)) + '</h2></div><ol class="rw-six">');
    for (i = 0; i < cards.length && i < 6; i++) {
      var c = cards[i], img = $(".thumb", c), badge = c.parentNode.classList.contains("lead-wrap") ? $(".badge-link", c.parentNode) : null;
      out.push('<li class="rw-card" data-i="' + i + '"><a class="rw-card-link" href="' + route(i) + '" data-open="' + i + '">' +
        (img ? '<span class="rw-thumb' + ($(".thumb-wrap.ink", c) ? " rw-ink" : $(".thumb-wrap.phone", c) ? " rw-phone" : "") + '"><img src="' + abs(img.getAttribute("src")) + '" alt="' + (img.getAttribute("alt") || "").replace(/"/g, "&quot;") + '" loading="lazy"></span>' : "") +
        '<span class="rw-card-body"><span class="rw-k">' + inner($(".lead-k", c)) + "</span>" +
        '<span class="rw-h" role="heading" aria-level="3">' + inner($("h4", c)) + "</span>" +
        '<span class="rw-what">' + inner($(".lead-what", c)) + "</span>" +
        '<span class="rw-role">' + inner($(".lead-role", c)) + "</span>" +
        '<span class="rw-log">' + $$(".hx-lead-log > div", c).map(function (row) {
          return '<span class="rw-log-row"><b>' + inner($("dt", row)) + "</b><span>" + inner($("dd", row)).replace(/<\/?ul>/g, "").replace(/<li>/g, '<span class="rw-li">').replace(/<\/li>/g, "</span>") + "</span></span>";
        }).join("") + "</span>" +
        '<span class="rw-go">' + inner($(".lead-go", c)) + "</span></span></a>" +
        (badge ? '<a class="rw-badge" href="' + abs(badge.getAttribute("href")) + '">' + badge.textContent.trim() + "</a>" : "") + "</li>");
    }
    out.push("</ol>");
    var facts = $$(".facts .fact", d);
    if (facts.length) out.push('<dl class="rw-facts">' + facts.map(function (f) { return "<div><dt>" + inner($("b", f)) + "</dt><dd>" + inner($("span", f)) + "</dd></div>"; }).join("") + "</dl>");
    out.push("</div>");
    /* 3. the other projects */
    var work = $("#work", d);
    out.push('<div role="region" class="rw-work" id="rw-work" aria-labelledby="rw-work-h"><div class="rw-head"><h2 id="rw-work-h">' + inner($(".section-head h2", work)) + '</h2></div><div class="rw-groups">' +
      $$(".more-g", work).map(function (g) {
        return '<div class="rw-group"><h3>' + inner($(".group-h", g)) + "</h3><ul>" + $$("li > a", g).map(function (a) {
          var t = $("img", a);
          return '<li><a href="' + abs(a.getAttribute("href")) + '">' + (t ? '<img src="' + abs(twin(t.getAttribute("src"))) + '" alt="" width="960" height="540" loading="lazy" decoding="async">' : "") +
            "<b>" + inner($("b", a)) + "</b><span>" + inner($("span", a)) + "</span></a></li>";
        }).join("") + "</ul></div>";
      }).join("") + "</div></div>");
    /* 4. how I work, and contact */
    var how = $("#how", d), band = $(".band", how);
    out.push('<div role="region" class="rw-how" id="rw-how" aria-labelledby="rw-how-h"><div class="rw-head"><h2 id="rw-how-h">' + inner($(".section-head h2", how)) + '</h2></div><ol class="rw-steps">' +
      $$(".method > li", how).map(function (li) {
        var c2 = tidy(li); $$(".codelines", c2).forEach(function (x) { x.remove(); });
        return "<li><b>" + inner($(".who", li)) + "</b><span>" + $$("p:not(.who)", c2).map(function (p) { return $$("span", p).length && p.classList.contains("pills") ? $$("span", p).map(function (s) { return '<i class="rw-pill">' + s.innerHTML + "</i>"; }).join(" ") : p.innerHTML; }).join("") + "</span></li>";
      }).join("") + "</ol>" +
      (band ? '<div class="rw-band"><h2>' + inner($("h2", band)) + '</h2><p class="rw-ctas">' + inner($(".band-ctas", band)) + "</p></div>" : "") + "</div>");
    var foot = $("footer.site .wrap", d);
    if (foot) out.push('<div class="rw-foot" role="contentinfo">' + $$(":scope > span", foot).map(function (s) { return "<p>" + inner(s) + "</p>"; }).join("") + "</div>");

    var box = document.createElement("div");
    box.id = "rw-folio";
    box.setAttribute("data-rw", K);
    box.innerHTML = out.join("");
    $$("[data-open]", box).forEach(function (a) { a.addEventListener("click", function (e) { openProject(+a.getAttribute("data-open"), e); }); });
    $$('a[href^="#rw-"]', box).forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); var t = $(a.getAttribute("href")); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }); });
    document.body.appendChild(box);
    function toHash() { var t = location.hash && document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ block: "start" }); }
    addEventListener("hashchange", toHash);
    toHash();
  }

  function start() {
    if (!PAGE) {
      chrome();
      sync();
      var mo = new MutationObserver(function () { sync(); chrome(); });
      mo.observe(root, { attributes: true, attributeFilter: ["class"] });
      if ($("#story")) mo.observe($("#story"), { attributes: true, attributeFilter: ["hidden"] });
      if (header()) mo.observe(header().parentNode, { childList: true });   // a world that rebuilds its bar gets the picker back
      return;
    }
    fetch(SITE + "index.html", { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error("index.html " + r.status);
      return r.text();
    }).then(function (t) {
      build(new DOMParser().parseFromString(t, "text/html"));
      sync();
    }).catch(function (e) { console.warn("folio: portfolio not built:", e.message); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
