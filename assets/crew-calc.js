/* Dollyday crew calculator. Pure client-side; no data leaves the page until the visitor sends the quote form.
   Base crews and hours: HireAHelper Movers Academy "How To Predict Job Times" table.
   Stairs: +30 to 60 minutes per set of stairs (same source). Heavy items: +30 minutes each (same source).
   Items over 400 lb: at least three movers (Angi, "How many movers do I need").
   Budget check: HireAHelper Denver 2026 median, $136.45 an hour for two movers, labor only, two-hour minimum. */
(function () {
  "use strict";
  var root = document.getElementById("crew-calculator");
  if (!root) { return; }
  var form = root.querySelector("form");
  var out = root.querySelector(".dd-out");

  var HOMES = {
    studio: { label: "studio or small apartment", crew: 2, load: 2, unload: 2, bothLo: 4, bothHi: 4, size: "Studio or 1 bedroom" },
    apt: { label: "2 to 3 bedroom apartment", crew: 2, load: 3, unload: 2, bothLo: 5, bothHi: 5, size: "2 bedrooms" },
    h23: { label: "2 to 3 bedroom house", crew: 3, load: 4, unload: 3, bothLo: 7, bothHi: 7, size: "3 bedrooms" },
    h34: { label: "3 to 4 bedroom house", crew: 4, load: 4, unload: 3, bothLo: 7, bothHi: 8, size: "3 bedrooms" },
    h4: { label: "4+ bedroom house", crew: 4, load: 5, unload: 4, bothLo: 8, bothHi: 10, size: "4 or more bedrooms" },
    big: { label: "large house", crew: 4, load: 6, unload: 4, bothLo: 10, bothHi: 10, size: "4 or more bedrooms", open: true }
  };
  var JOBS = {
    load: { label: "loading only", need: "Load a truck or trailer" },
    unload: { label: "unloading only", need: "Unload a truck or trailer" },
    both: { label: "loading and unloading", need: "Load and unload" }
  };
  var PER_MOVER = 68.225; // half of HireAHelper's $136.45 Denver two-mover labor-only median (as of December 2026)
  var MIN_HRS = 2;

  function val(name) {
    var f = form.elements[name];
    if (!f) { return ""; }
    if (f.length && !f.tagName) { for (var i = 0; i < f.length; i++) { if (f[i].checked) { return f[i].value; } } return ""; }
    if (f.type === "checkbox") { return f.checked ? f.value : ""; }
    return f.value;
  }
  function num(name) { var n = parseInt(val(name), 10); return isNaN(n) ? 0 : n; }
  function hrs(h) { return String(Math.round(h * 4) / 4); }
  function money(n) { return "$" + (Math.round(n / 5) * 5).toLocaleString("en-US"); }
  function setText(sel, t) { var e = root.querySelector(sel); if (e) { e.textContent = t; } }

  function compute() {
    var home = HOMES[val("home")] || HOMES.apt;
    var job = val("job") || "both";
    var usesPick = job !== "unload", usesDrop = job !== "load";
    var stairsP = usesPick ? num("stairs_from") : 0, stairsD = usesDrop ? num("stairs_to") : 0;
    var elevP = usesPick && !!val("elev_from"), elevD = usesDrop && !!val("elev_to");
    var carry = val("carry") === "long";
    var heavy = num("heavy");
    var baseLo, baseHi;
    if (job === "load") { baseLo = baseHi = home.load; }
    else if (job === "unload") { baseLo = baseHi = home.unload; }
    else { baseLo = home.bothLo; baseHi = home.bothHi; }
    var flights = stairsP + stairsD;
    var stairLo = flights * 0.5, stairHi = flights * 1;
    var heavyH = heavy * 0.5;
    var crew = home.crew, why = [];
    if (heavy > 0 && crew < 3) { crew = 3; why.push("an item over 400 lb calls for at least three movers"); }
    var suggestBump = (carry || flights >= 3) && crew < 6;
    return { home: home, job: job, jobInfo: JOBS[job], baseLo: baseLo, baseHi: baseHi, flights: flights, stairsP: stairsP, stairsD: stairsD,
      stairLo: stairLo, stairHi: stairHi, heavy: heavy, heavyH: heavyH, lo: baseLo + stairLo + heavyH, hi: baseHi + stairHi + heavyH,
      crew: crew, why: why, carry: carry, elevP: elevP, elevD: elevD, suggestBump: suggestBump };
  }

  var lastCrew = "";
  function drawCrew(n, bump) {
    var box = root.querySelector(".dd-crew");
    if (lastCrew === n + "/" + bump) { return; }
    lastCrew = n + "/" + bump;
    box.setAttribute("aria-label", n + " movers recommended" + (bump ? ", plus one more worth pricing" : ""));
    while (box.firstChild) { box.removeChild(box.firstChild); }
    var ns = "http://www.w3.org/2000/svg";
    for (var i = 0; i < n + (bump ? 1 : 0); i++) {
      var s = document.createElementNS(ns, "svg");
      s.setAttribute("viewBox", "0 0 40 64"); s.setAttribute("width", "40"); s.setAttribute("height", "64");
      s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
      s.setAttribute("class", "dd-mover" + (i >= n ? " maybe" : ""));
      s.style.setProperty("--i", String(i));
      var parts = [
        ["path", { d: "M13 46v14M27 46v14", "class": "legs" }],
        ["rect", { x: 7, y: 22, width: 26, height: 26, rx: 9 }],
        ["rect", { x: 10, y: 28, width: 20, height: 14, rx: 2, "class": "box" }],
        ["circle", { cx: 20, cy: 11, r: 8 }],
        ["path", { d: "M11.5 10a8.5 8.5 0 0 1 17 0z", "class": "cap" }]
      ];
      parts.forEach(function (p) { var e = document.createElementNS(ns, p[0]); for (var k in p[1]) { e.setAttribute(k, String(p[1][k])); } s.appendChild(e); });
      box.appendChild(s);
    }
  }

  function bar(r) {
    var max = Math.max(r.hi, 1);
    [["base", r.baseHi], ["stairs", r.stairHi], ["heavy", r.heavyH]].forEach(function (s) {
      var e = root.querySelector(".dd-seg." + s[0]);
      e.style.setProperty("--w", (s[1] / max * 100).toFixed(2) + "%");
      e.hidden = s[1] <= 0;
    });
    var lo = root.querySelector(".dd-lo");
    lo.style.setProperty("--x", (r.lo / max * 100).toFixed(2) + "%");
    lo.hidden = r.lo >= r.hi;
  }

  function summary(r) {
    var range = r.lo === r.hi ? hrs(r.lo) : hrs(r.lo) + " to " + hrs(r.hi);
    var bits = [];
    if (r.stairsP) { bits.push(r.stairsP + " flight" + (r.stairsP > 1 ? "s" : "") + " at pickup"); }
    if (r.stairsD) { bits.push(r.stairsD + " flight" + (r.stairsD > 1 ? "s" : "") + " at drop-off"); }
    if (r.elevP) { bits.push("elevator at pickup"); }
    if (r.elevD) { bits.push("elevator at drop-off"); }
    if (r.carry) { bits.push("long walk to the truck"); }
    if (r.heavy) { bits.push(r.heavy + " item" + (r.heavy > 1 ? "s" : "") + " over 400 lb"); }
    return "Crew calculator: " + r.crew + " movers, about " + range + (r.home.open ? "+" : "") + " hrs, " + r.jobInfo.label + ", " + r.home.label +
      (bits.length ? ". Access: " + bits.join(", ") : ". Ground level, truck at the door") + ".";
  }

  function render() {
    var r = compute();
    drawCrew(r.crew, r.suggestBump);
    bar(r);
    var plus = r.home.open ? "+" : "";
    setText(".dd-n", String(r.crew));
    setText(".dd-h", (r.lo === r.hi ? hrs(r.lo) : hrs(r.lo) + "–" + hrs(r.hi)) + plus);
    setText(".dd-mh", (r.lo === r.hi ? hrs(r.crew * r.lo) : hrs(r.crew * r.lo) + "–" + hrs(r.crew * r.hi)) + plus);

    var words = "For " + r.jobInfo.label + " a " + r.home.label + ", the published starting point is " + r.home.crew + " movers and about " +
      (r.baseLo === r.baseHi ? hrs(r.baseLo) : hrs(r.baseLo) + " to " + hrs(r.baseHi)) + " hours" + (r.home.open ? " or more" : "") + ".";
    if (r.flights) { words += " Your " + r.flights + " flight" + (r.flights > 1 ? "s" : "") + " of stairs add roughly " + hrs(r.stairLo) + " to " + hrs(r.stairHi) + " hours."; }
    if (r.heavy) { words += " Heavy pieces add about " + hrs(r.heavyH) + " hour" + (r.heavyH === 1 ? "" : "s") + "."; }
    if (r.why.length) { words += " We raised the crew to " + r.crew + " because " + r.why.join(" and ") + "."; }
    setText(".dd-words", words);

    var flags = root.querySelector(".dd-flags");
    while (flags.firstChild) { flags.removeChild(flags.firstChild); }
    function flag(t) { var li = document.createElement("li"); li.textContent = t; flags.appendChild(li); }
    if (r.suggestBump) { flag("Faded mover: worth asking crews to price one more person. " + (r.carry ? "A long carry to the truck " : "Three or more flights ") + "is where an extra pair of hands often shortens the day."); }
    if (r.elevP || r.elevD) { flag("Elevator: no published rule puts a number on elevator waits, so we did not add time. Reserve it, and ask crews how they plan around it."); }
    if (r.carry) { flag("Long carry: time depends on the distance and the path, so we did not add hours. Measure it roughly and tell the crew."); }
    if (r.job === "both") { flag("Drive time between addresses is not included. You drive the truck; ask whether the crew bills its own travel."); }
    flags.hidden = !flags.firstChild;

    var bill = Math.max(r.lo, MIN_HRS), billHi = Math.max(r.hi, MIN_HRS);
    var cLo = r.crew * bill * PER_MOVER, cHi = r.crew * billHi * PER_MOVER;
    setText(".dd-cost", r.home.open ? "From " + money(cLo) : (cHi - cLo < 5 ? money(cLo) : money(cLo) + " to " + money(cHi)));
    setText(".dd-formula", r.crew + " movers × " + (bill === billHi ? hrs(bill) : hrs(bill) + "–" + hrs(billHi)) + " hrs × $68.23 per mover-hour");
    root.setAttribute("data-summary", summary(r));
    root.setAttribute("data-need", r.jobInfo.need);
    root.setAttribute("data-size", r.home.size);
    out.classList.add("live");
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });

  var send = root.querySelector(".dd-send");
  if (send) {
    send.addEventListener("click", function () {
      var q = document.querySelector("#quote form[data-lead]");
      if (!q) { location.href = "#quote"; return; }
      if (q.elements.notes) { q.elements.notes.value = (root.getAttribute("data-summary") || "").slice(0, 600); }
      function pick(sel, v) { if (!sel) { return; } for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].text === v) { sel.selectedIndex = i; return; } } }
      pick(q.elements.crew_need, root.getAttribute("data-need"));
      pick(q.elements.home_size, root.getAttribute("data-size"));
      var card = document.getElementById("quote");
      var tip = card.querySelector(".dd-prefilled"); if (tip) { tip.hidden = false; }
      card.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      if (q.elements.name) { setTimeout(function () { q.elements.name.focus({ preventScroll: true }); }, 350); }
    });
  }
  // Hand-off from the truck size picker: /how-many-movers-do-i-need/?home=h23#crew-calculator
  var pre = /[?&]home=([a-z0-9]+)/.exec(location.search);
  if (pre && HOMES[pre[1]] && form.elements.home) { form.elements.home.value = pre[1]; }
  render();
})();
