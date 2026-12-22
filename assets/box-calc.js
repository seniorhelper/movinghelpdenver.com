/* Dollyday moving box calculator. Pure client-side: nothing stored, nothing sent.
   Base counts by home size: MovingHelp.com (U-Haul's moving labor marketplace), "How Many Moving Boxes Do I Need", posted Aug 10, 2023.
   Box volumes: U-Haul box listings (1.5, 3, 4.5, 6 cu ft). Wardrobe box 10 to 14 cu ft: HireAHelper size guide, updated Jul 27, 2026.
   Tape: about 10 boxes a roll (U-Haul product answer) to about 13 (HireAHelper lists 6 rolls for 80 boxes).
   Paper: U-Haul, 10 to 15 lb for one bedroom plus 5 to 10 lb for each extra bedroom.
   Everything in RULES is this site's own planning assumption, printed in the table on the page. */
(function () {
  "use strict";
  var root = document.getElementById("box-calculator");
  if (!root) { return; }
  var form = root.querySelector("form");
  var KEYS = ["s", "m", "l", "x", "w"];
  var HOMES = {
    studio: { label: "studio", beds: 1, usual: 1, s: 6, m: 10, l: 2, x: 2, w: 3, size: "Studio or 1 bedroom" },
    b1: { label: "1-bedroom", beds: 1, usual: 1, s: 8, m: 12, l: 2, x: 2, w: 3, size: "Studio or 1 bedroom" },
    b2: { label: "2-bedroom", beds: 2, usual: 2, s: 11, m: 21, l: 4, x: 4, w: 8, size: "2 bedrooms" },
    b3: { label: "3-bedroom", beds: 3, usual: 3, s: 16, m: 34, l: 7, x: 6, w: 11, size: "3 bedrooms" },
    b4: { label: "4-bedroom", beds: 4, usual: 4, s: 18, m: 41, l: 9, x: 8, w: 16, size: "4 or more bedrooms" }
  };
  // [low, high]
  var RULES = {
    full: { spare: [0.7, 0.9], usual: [0.9, 1.15], packed: [1.15, 1.4] },
    person: { more: { m: [2, 4], l: [1, 2] }, fewer: { m: [-2, -1], l: [-1, 0] } },
    kitchen: { light: { s: [-2, -1], m: [-3, -1] }, usual: {}, full: { s: [2, 4], m: [3, 6] } },
    room: { s: [3, 6], m: [4, 8], l: [1, 2] },
    shelf: [2.5, 1.5], // feet of books per small box
    rod: [2, 1.5]      // feet of packed closet rod per wardrobe box
  };
  var ITEMS = [
    ["s", "Small boxes, 1.5 cu ft", "Books, cans, tools, records"],
    ["m", "Medium boxes, 3 cu ft", "Pots, small appliances, toys, decor"],
    ["l", "Large boxes, 4.5 cu ft", "Lampshades, linens, bulky light things"],
    ["x", "Extra-large boxes, 6 cu ft", "Comforters, pillows, winter coats"],
    ["w", "Wardrobe boxes", "Clothes that stay on hangers"]
  ];

  function val(name) {
    var f = form.elements[name]; if (!f) { return ""; }
    if (f.length && !f.tagName) { for (var i = 0; i < f.length; i++) { if (f[i].checked) { return f[i].value; } } return ""; }
    return f.value;
  }
  var bad = "";
  function num(name, max, label) {
    var e = form.elements[name], raw = e.value, n = raw === "" ? 0 : Number(raw);
    var wrong = (e.validity && e.validity.badInput) || !isFinite(n) || n < 0 || n > max;
    e.setAttribute("aria-invalid", wrong ? "true" : "false");
    if (wrong) { if (!bad) { bad = label + ": enter a number from 0 to " + max + "."; } return 0; }
    return n;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text != null) { e.textContent = text; } return e; }
  function span(a, b) { return a === b ? String(a) : a + " to " + b; }

  function compute() {
    bad = "";
    var home = HOMES[val("home")] || HOMES.b2;
    var people = Math.round(num("people", 12, "People"));
    if (people < 1 && !bad) { bad = "People: enter at least 1."; form.elements.people.setAttribute("aria-invalid", "true"); }
    var rooms = Math.round(num("rooms", 8, "Extra packed spaces"));
    var shelf = num("shelf", 300, "Extra feet of books");
    var hang = val("hang"), rod = hang === "measure" ? num("rod", 100, "Feet of closet rod") : 0;
    var f = RULES.full[val("full")] || RULES.full.usual, lo = {}, hi = {};
    KEYS.forEach(function (k) { lo[k] = home[k] * f[0]; hi[k] = home[k] * f[1]; });
    function add(rule, times) {
      for (var k in rule) { lo[k] += rule[k][0] * times; hi[k] += rule[k][1] * times; }
    }
    var diff = people - home.usual;
    if (!bad && diff > 0) { add(RULES.person.more, diff); }
    if (!bad && diff < 0) { add(RULES.person.fewer, -diff); }
    add(RULES.kitchen[val("kitchen")] || {}, 1);
    add(RULES.room, rooms);
    lo.s += shelf / RULES.shelf[0]; hi.s += shelf / RULES.shelf[1];
    if (hang === "measure") { lo.w = rod / RULES.rod[0]; hi.w = rod / RULES.rod[1]; }
    if (hang === "none") { lo.w = hi.w = 0; }
    var tl = 0, th = 0, vl = 0, vh = 0, V = { s: [1.5, 1.5], m: [3, 3], l: [4.5, 4.5], x: [6, 6], w: [10, 14] };
    KEYS.forEach(function (k) {
      lo[k] = k === "w" ? Math.ceil(lo[k] - 1e-9) : Math.round(lo[k]); hi[k] = Math.ceil(hi[k] - 1e-9);
      if (k !== "w") { lo[k] = Math.max(1, lo[k]); }
      hi[k] = Math.max(lo[k], hi[k]);
      tl += lo[k]; th += hi[k]; vl += lo[k] * V[k][0]; vh += hi[k] * V[k][1];
    });
    var pl = 10 + 5 * (home.beds - 1), ph = 15 + 10 * (home.beds - 1);
    return { bad: bad, home: home, people: people, rooms: rooms, shelf: shelf, hang: hang, lo: lo, hi: hi, tl: tl, th: th,
      tape: [Math.ceil(tl / 13), Math.ceil(th / 10)], paper: [pl, ph], vol: [Math.round(vl / 10) * 10, Math.round(vh / 10) * 10] };
  }

  function render() {
    root.querySelector(".bx-rod").hidden = val("hang") !== "measure";
    var r = compute();
    var err = root.querySelector(".bx-err"), res = root.querySelector(".bx-res");
    err.textContent = r.bad; err.hidden = !r.bad; res.hidden = !!r.bad;
    root.querySelector(".r2-send").disabled = !!r.bad; root.querySelector(".r2-print").disabled = !!r.bad;
    if (r.bad) { return; }
    root.querySelector(".bx-total").textContent = span(r.tl, r.th) + " boxes";
    root.querySelector(".bx-words").textContent = "For a " + r.home.label + " home with " + r.people + (r.people === 1 ? " person" : " people") +
      ". Buy the low number first and keep the store open to you for the rest.";
    var body = root.querySelector(".bx-list tbody"); body.textContent = "";
    function row(name, note, amount) {
      var tr = el("tr"), th = el("th", "", name); th.setAttribute("scope", "row");
      th.appendChild(el("small", "", note)); tr.appendChild(th); tr.appendChild(el("td", "", amount)); tr.appendChild(el("td", "bx-have")); body.appendChild(tr);
    }
    ITEMS.forEach(function (i) { if (r.hi[i[0]] > 0) { row(i[1], i[2], span(r.lo[i[0]], r.hi[i[0]])); } });
    row("Packing tape, 55-yard rolls", "Plus a dispenser for each person packing", span(r.tape[0], r.tape[1]));
    row("Packing paper", "Unprinted, so ink stays off the dishes", span(r.paper[0], r.paper[1]) + " lb");
    row("Markers", "Room and contents on two sides", "2");
    root.querySelector(".bx-vol").textContent = "Stacked, these boxes take up roughly " + span(r.vol[0], r.vol[1]) + " cubic feet. That is boxes only, before furniture.";
    var flags = root.querySelector(".bx-flags"); flags.textContent = "";
    function flag(t) { flags.appendChild(el("li", "", t)); }
    if (r.home === HOMES.b4) { flag("The published guide stops at four bedrooms. For five or more, add one packed space for each extra bedroom."); }
    if (r.hang === "none") { flag("No wardrobe boxes counted. Folded clothes can ride in dresser drawers if your crew agrees, or in suitcases. Otherwise add a few large boxes."); }
    if (r.shelf >= 20) { flag("That is a lot of books. Keep them in small boxes: a medium box full of books gets heavy fast."); }
    flags.hidden = !flags.firstChild;
    root.setAttribute("data-summary", "Box estimate: " + span(r.tl, r.th) + " boxes (" + ITEMS.filter(function (i) { return r.hi[i[0]] > 0; }).map(function (i) {
      return span(r.lo[i[0]], r.hi[i[0]]) + " " + { s: "small", m: "medium", l: "large", x: "extra-large", w: "wardrobe" }[i[0]]; }).join(", ") + "). Home: " + r.home.label + ", " + r.people + (r.people === 1 ? " person" : " people") +
      (r.rooms ? ", plus " + r.rooms + " packed garage, basement or office space" + (r.rooms > 1 ? "s" : "") : "") + ".");
    root.setAttribute("data-size", r.home.size);
  }
  // Changing the home size resets the people box until the visitor edits it.
  var touched = false;
  form.elements.people.addEventListener("input", function () { touched = true; });
  form.elements.home.addEventListener("change", function () { if (!touched) { form.elements.people.value = String((HOMES[val("home")] || HOMES.b2).usual); } });
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  render();
})();
