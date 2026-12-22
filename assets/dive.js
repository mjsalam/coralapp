/* getcoralapp.com — the dive: water colour, light, depth gauge, reveals, the walkthrough and roadmap votes. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Store buttons ---------- */
  var STORE_URL = "https://apps.apple.com/app/id6760260509";
  document.querySelectorAll("[data-store]").forEach(function (a) { a.href = STORE_URL; });

  /* ---------- The descent ---------- */
  var stops = [[0, [29, 127, 146]], [0.1, [15, 90, 105]], [0.28, [8, 52, 62]], [0.5, [4, 26, 32]], [0.78, [2, 10, 13]], [1, [1, 4, 6]]];
  function water(p) {
    for (var i = 1; i < stops.length; i++) {
      if (p <= stops[i][0]) {
        var a = stops[i - 1], b = stops[i], t = (p - a[0]) / (b[0] - a[0]);
        return "rgb(" + [0, 1, 2].map(function (k) { return Math.round(a[1][k] + (b[1][k] - a[1][k]) * t); }).join(",") + ")";
      }
    }
    return "rgb(1,4,6)";
  }
  var gauge = document.querySelector(".gauge");
  var num = gauge && gauge.querySelector(".num");
  var zone = gauge && gauge.querySelector(".zone");
  var marks = Array.prototype.slice.call(document.querySelectorAll("[data-depth]"));
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function depthAt(y) {
    var pts = marks.map(function (el) { return [el.getBoundingClientRect().top + window.scrollY + 80, +el.getAttribute("data-depth")]; });
    if (!pts.length) return 0;
    if (y <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      if (y <= pts[i][0]) { var t = (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t; }
    }
    return pts[pts.length - 1][1];
  }
  var ticking = false;
  function frame() {
    ticking = false;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    var p = clamp(window.scrollY / max);
    var s = doc.style;
    s.setProperty("--water", water(p));
    s.setProperty("--light", clamp(1 - p / 0.42).toFixed(3));
    s.setProperty("--deep", (clamp((p - 0.08) / 0.85) * 0.9).toFixed(3));
    if (!reduce) {
      var l = clamp(window.scrollY / 600);
      s.setProperty("--lift", (-40 * l).toFixed(1) + "px");
      s.setProperty("--heroOp", (1 - l).toFixed(3));
    }
    if (gauge) {
      var d = Math.round(depthAt(window.scrollY + window.innerHeight * 0.5));
      gauge.classList.toggle("on", window.scrollY > 120);
      gauge.style.setProperty("--gp", (p * 100).toFixed(2) + "%");
      num.textContent = d === 0 ? "0 m" : "−" + d.toLocaleString("en-US") + " m";
      zone.textContent = d < 200 ? "SUNLIT" : d < 1000 ? "TWILIGHT" : "MIDNIGHT";
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  frame();

  /* ---------- Sections come out of the murk ---------- */
  var em = document.querySelectorAll(".emerge");
  if (reduce || !("IntersectionObserver" in window)) {
    em.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -15% 0px" });
    em.forEach(function (el) { io.observe(el); });
  }

  /* ---------- How it connects ---------- */
  var levels = Array.prototype.slice.call(document.querySelectorAll(".levels li"));
  if (levels.length) {
    var step = 0;
    var at = document.getElementById("c-at"), h = document.getElementById("c-h"), b = document.getElementById("c-b");
    var next = document.getElementById("c-next"), up = document.getElementById("c-up");
    function show(n) {
      step = n;
      levels.forEach(function (li, i) {
        li.className = i < n ? "past" : i === n ? "now" : "";
        li.querySelector("button").setAttribute("aria-current", i === n ? "step" : "false");
      });
      var li = levels[n];
      at.textContent = li.getAttribute("data-at") + " · " + (n + 1) + " of " + levels.length;
      h.textContent = li.getAttribute("data-h");
      b.textContent = li.getAttribute("data-b");
      next.textContent = n < levels.length - 1 ? "Deeper" : "Back to the surface";
      up.disabled = n === 0;
    }
    levels.forEach(function (li, i) { li.querySelector("button").addEventListener("click", function () { show(i); }); });
    next.addEventListener("click", function () { show(step < levels.length - 1 ? step + 1 : 0); });
    up.addEventListener("click", function () { if (step > 0) show(step - 1); });
    show(0);
  }

  /* ---------- Roadmap votes ----------
     VOTE_API is the vote counter's address (counts only: no accounts, no cookies, nothing about you).
     Empty would turn the buttons off and say voting opens soon. */
  var VOTE_API = "https://coral-votes.mark-salam.workers.dev";
  var box = document.querySelector(".card.vote");
  if (box) {
    var status = box.querySelector(".status");
    var buttons = Array.prototype.slice.call(box.querySelectorAll("button[data-idea]"));
    var KEY = "coral.roadmap.votes";
    var mine = {};
    try { mine = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { mine = {}; }
    function paint(counts) {
      var n = 0;
      buttons.forEach(function (btn) {
        var id = btn.getAttribute("data-idea"), on = !!mine[id], name = btn.getAttribute("data-name");
        if (on) n++;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.setAttribute("aria-label", (on ? "Remove your vote for " : "Vote for ") + name);
        var c = counts && typeof counts[id] === "number" ? counts[id] : null;
        btn.querySelector(".lbl").textContent = c !== null ? String(c) : on ? "Voted" : "Vote";
      });
      status.textContent = n === 0 ? "One vote per idea, no account needed" : "You voted for " + n + (n === 1 ? " idea" : " ideas") + ". Thank you.";
    }
    if (!VOTE_API) {
      buttons.forEach(function (btn) { btn.disabled = true; });
      status.innerHTML = 'Voting opens soon. Until then, tell us at <a class="link" href="mailto:support@getcoralapp.com?subject=Coral%20roadmap">support@getcoralapp.com</a>';
    } else {
      var counts = {};
      fetch(VOTE_API + "/votes").then(function (r) { return r.ok ? r.json() : {}; }).then(function (c) { counts = c || {}; paint(counts); }).catch(function () { paint(null); });
      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-idea"), on = !mine[id];
          mine[id] = on; if (!on) delete mine[id];
          try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) {}
          if (typeof counts[id] === "number") counts[id] = Math.max(0, counts[id] + (on ? 1 : -1));
          paint(counts);
          fetch(VOTE_API + "/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: id, on: on }) }).catch(function () {});
        });
      });
      paint(null);
    }
  }

  /* ---------- Something missing? ----------
     A written idea goes to the same counter: the words and the day, nothing about who sent it.
     Without JavaScript, or a counter, the email link above it stays. */
  var form = document.getElementById("suggest");
  if (form && VOTE_API && window.fetch) {
    var mail = document.getElementById("suggest-mail"), text = document.getElementById("suggest-text");
    var trap = document.getElementById("suggest-website"), said = document.getElementById("suggest-said");
    var send = form.querySelector("button"), busy = false;
    mail.hidden = true; form.hidden = false;
    function say(words, bad) { said.textContent = words; said.classList.toggle("bad", !!bad); }
    text.addEventListener("input", function () { say(""); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var words = text.value.trim();
      if (busy) return;
      if (words.length < 4) { say("Write a few words first.", true); text.focus(); return; }
      busy = true; send.disabled = true; say("Sending…");
      fetch(VOTE_API + "/idea", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: words, website: trap.value }) })
        .then(function (r) {
          if (r.ok) { text.value = ""; say("Thank you. We read every one."); }
          else if (r.status === 429) say("That’s all we can take today. Please try again tomorrow.", true);
          else say("That didn’t send. Please try again, or email us.", true);
        })
        .catch(function () { say("That didn’t send. Check your connection and try again.", true); })
        .then(function () { busy = false; send.disabled = false; });
    });
  }
})();

// The tour video: a dialog that plays on open and stops on close.
(function () {
  var d = document.getElementById("tour"), open = document.getElementById("tour-open");
  if (!d || !open || typeof d.showModal !== "function") { if (open) open.hidden = !d; return; }
  var v = document.getElementById("tour-video");
  open.addEventListener("click", function () { d.showModal(); var p = v.play(); if (p && p.catch) p.catch(function () {}); });
  document.getElementById("tour-close").addEventListener("click", function () { d.close(); });
  d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  d.addEventListener("close", function () { v.pause(); open.focus(); });
})();
