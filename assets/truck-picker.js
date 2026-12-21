/* Dollyday truck size picker. Pure client-side.
   Truck capacities and home pairings: U-Haul "Moving Truck Sizes" guide (cargo van 245 cu ft; 10 ft 402, studio to 1 BR;
   15 ft 764, 1 BR home or 2 BR apartment; 20 ft 1,016, 2 BR home or 3 BR apartment; 26 ft 1,682, 3 to 4 BR home), checked Dec 2026.
   Storage units and piles: plain geometry (length x width x height x how full). */
(function () {
  "use strict";
  var root = document.getElementById("truck-size-picker");
  if (!root) { return; }
  var form = root.querySelector("form");
  var TRUCKS = [
    { id: "van", name: "Cargo van", cap: 245 },
    { id: "t10", name: "10 ft", cap: 402 },
    { id: "t15", name: "15 ft", cap: 764 },
    { id: "t20", name: "20 ft", cap: 1016 },
    { id: "t26", name: "26 ft", cap: 1682 }
  ];
  // [truck index U-Haul pairs with the home, crew calculator preset, quote-form home size]
  var PAIR = {
    apt: { studio: [1, "studio", "Studio or 1 bedroom"], b1: [1, "studio", "Studio or 1 bedroom"], b2: [2, "apt", "2 bedrooms"],
           b3: [3, "apt", "3 bedrooms"], b4: [4, "h34", "4 or more bedrooms"], b5: [5, "big", "4 or more bedrooms"] },
    house: { studio: [1, "studio", "Studio or 1 bedroom"], b1: [2, "studio", "Studio or 1 bedroom"], b2: [3, "h23", "2 bedrooms"],
             b3: [4, "h34", "3 bedrooms"], b4: [4, "h4", "4 or more bedrooms"], b5: [5, "big", "4 or more bedrooms"] }
  };
  var LABEL = { studio: "studio", b1: "1-bedroom", b2: "2-bedroom", b3: "3-bedroom", b4: "4-bedroom", b5: "5-plus-bedroom" };

  function v(name) {
    var f = form.elements[name]; if (!f) { return ""; }
    if (f.length && !f.tagName) { for (var i = 0; i < f.length; i++) { if (f[i].checked) { return f[i].value; } } return ""; }
    if (f.type === "checkbox") { return f.checked; }
    return f.value;
  }
  function n(name) { var x = parseFloat(v(name)); return isNaN(x) || x < 0 ? 0 : Math.min(x, 200); }
  function cu(x) { return Math.round(x).toLocaleString("en-US"); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }

  function render() {
    var type = v("ttype"), beds = v("beds");
    var storOn = v("stor_on"), pileOn = v("pile_on");
    root.querySelector(".tp-stor").hidden = !storOn;
    root.querySelector(".tp-pile").hidden = !pileOn;
    var pair = beds === "none" ? null : PAIR[type][beds];
    var base = 0, baseTxt = "";
    if (pair) {
      if (pair[0] >= TRUCKS.length) { base = TRUCKS[4].cap + 1; baseTxt = "more than one 26 ft truck"; }
      else { base = TRUCKS[pair[0]].cap; baseTxt = TRUCKS[pair[0]].name + " truck (" + cu(base) + " cu ft)"; }
    }
    var stor = storOn ? n("sw") * n("sl") * (n("sh") || 8) * (parseInt(v("sf"), 10) / 100) : 0;
    var pile = pileOn ? n("pl") * n("pw") * n("ph") : 0;
    var extra = stor + pile, total = base + extra;
    var pick = -1;
    for (var i = 0; i < TRUCKS.length; i++) { if (TRUCKS[i].cap >= total && total > 0) { pick = i; break; } }

    // bars
    var ul = root.querySelector(".tp-bars"); ul.textContent = "";
    TRUCKS.forEach(function (t, i) {
      var pct = total > 0 ? Math.round(total / t.cap * 100) : 0;
      var li = el("li", (pct > 100 ? "over" : "") + (i === pick ? " pick" : ""));
      li.appendChild(el("span", "nm", t.name));
      var tr = el("span", "tr"), fl = el("span", "fl"); fl.style.setProperty("--w", Math.min(pct, 100) + "%");
      tr.appendChild(fl); li.appendChild(tr);
      li.appendChild(el("span", "pc", total > 0 ? (pct > 100 ? "over" : pct + "%") : "–"));
      ul.appendChild(li);
    });
    ul.setAttribute("aria-label", "Estimated load of " + cu(total) + " cubic feet compared with each truck's capacity");

    var big = root.querySelector(".tp-pick"), cap = root.querySelector(".tp-cap"), words = root.querySelector(".tp-words");
    var sentence;
    if (total <= 0) {
      big.textContent = "Add something to move"; cap.textContent = "";
      sentence = "Pick a home size, or measure a storage unit or a pile, to see which truck fits.";
    } else if (pick === -1) {
      big.textContent = "More than one 26 ft truck"; cap.textContent = beds === "b5" ? "beyond 1,682 cu ft" : "about " + cu(total) + " cu ft";
      sentence = "That is more than the largest rental truck holds (1,682 cu ft). Plan two loads, a second vehicle, or ask full-service movers to quote it.";
    } else {
      big.textContent = TRUCKS[pick].name + (pick === 0 ? "" : " truck"); cap.textContent = cu(TRUCKS[pick].cap) + " cu ft of space";
      var pairTxt = !pair ? "" : (type === "apt" && beds === "b4") ? "U-Haul's guide lists its 26 ft truck for 3 to 4 bedroom homes, the closest match for a 4-bedroom apartment. " :
        "U-Haul's size guide pairs a " + LABEL[beds] + " " + (type === "apt" ? "apartment" : "house") + " with a " + baseTxt + ". ";
      sentence = pairTxt +
        (extra > 0 ? "Your extras add about " + cu(extra) + " cu ft, for roughly " + cu(total) + " cu ft in all, so the " + TRUCKS[pick].name + " size is the smallest that holds it with your home counted as a full truck." :
          (pair ? "With nothing extra, that is the size to book." : "Your measured load is about " + cu(total) + " cu ft."));
    }
    words.textContent = sentence;

    // flags
    var flags = root.querySelector(".tp-flags"); flags.textContent = "";
    function flag(t) { flags.appendChild(el("li", "", t)); }
    if (pick > -1 && extra > 0 && total / TRUCKS[pick].cap > 0.85) { flag("You would fill most of this truck. If anything is uncounted, size up: a second trip costs more than a bigger rental."); }
    if (v("park") === "meter") { flag("Denver metered street: the city says meter bagging can take up to 72 hours to process and asks for requests at least a week ahead. Meters are free on Sundays and city holidays."); }
    if (v("park") === "street" && pick >= 3) { flag("A " + TRUCKS[pick].name + " truck needs its own length of curb plus room behind it to slide out the ramp. Measure the space and check the city's rules for your block."); }
    if (v("park") === "lot") { flag("Apartment lot or dock: ask management for any truck length limit and reserved move hours before you book a big truck."); }
    if (beds === "b5") { flag("U-Haul's guide tops out at 3 to 4 bedrooms for its 26 ft truck. Bigger homes usually need two loads or a full-service mover."); }

    // crew hand-off
    var crew = root.querySelector(".tp-crew");
    crew.href = "/how-many-movers-do-i-need/" + (pair ? "?home=" + pair[1] : "") + "#crew-calculator";

    var sum = "Truck plan: " + (total <= 0 ? "not set" : pick === -1 ? "more than one 26 ft truck" + (beds === "b5" ? "" : " (about " + cu(total) + " cu ft)") : TRUCKS[pick].name + " (" + cu(TRUCKS[pick].cap) + " cu ft)") +
      (pair ? ". Home: " + LABEL[beds] + " " + (type === "apt" ? "apartment" : "house") : "") +
      (stor > 0 ? ". Storage unit about " + cu(stor) + " cu ft" : "") + (pile > 0 ? ". Extra pile about " + cu(pile) + " cu ft" : "") +
      ". Truck parks: " + root.querySelector("#tp-park").selectedOptions[0].text + ".";
    root.setAttribute("data-summary", sum);
    root.setAttribute("data-size", pair ? pair[2] : "");
  }
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  render();
})();
