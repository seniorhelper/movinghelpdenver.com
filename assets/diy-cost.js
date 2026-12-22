/* Dollyday DIY move cost calculator (local Denver moves). Pure client-side: nothing stored, nothing sent.
   No built-in prices. The one starting figure is 8 miles per gallon, the low end of the 8 to 10 mpg
   U-Haul lists for its 26 ft truck (opened December 2026); the visitor can change it. */
(function () {
  "use strict";
  var root = document.getElementById("diy-cost-calculator");
  if (!root) { return; }
  var form = root.querySelector("form");
  var MAX = { days: 60, miles: 5000, mpg: 60, crew: 12, hload: 48, hunload: 48, min: 12, ownh: 300 };
  var bad = "";
  function val(name) {
    var f = form.elements[name]; if (!f) { return ""; }
    if (f.length && !f.tagName) { for (var i = 0; i < f.length; i++) { if (f[i].checked) { return f[i].value; } } return ""; }
    return f.value;
  }
  function num(name) {
    var e = form.elements[name], n = e.value === "" ? 0 : Number(e.value), max = MAX[name] || 100000;
    var wrong = (e.validity && e.validity.badInput) || !isFinite(n) || n < 0 || n > max;
    e.setAttribute("aria-invalid", wrong ? "true" : "false");
    if (wrong) {
      if (!bad) { bad = root.querySelector("label[for='" + e.id + "']").firstChild.textContent.trim() + ": enter a number from 0 to " + max.toLocaleString("en-US") + "."; }
      return 0;
    }
    return n;
  }
  function blank(name) { return form.elements[name].value === ""; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text != null) { e.textContent = text; } return e; }
  function money(n) { return "$" + (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hrs(h) { return String(Math.round(h * 100) / 100); }
  function plural(n, w) { return hrs(n) + " " + w + (n === 1 ? "" : "s"); }

  function compute() {
    bad = "";
    var days = num("days"), day = num("day"), miles = num("miles"), permile = num("permile"), mpg = num("mpg"), gas = num("gas");
    var fees = num("fees"), cover = num("cover"), equip = num("equip"), boxes = num("boxes");
    var crew = num("crew"), rate = num("rate"), min = num("min"), trip = num("trip"), a = num("hload"), b = num("hunload");
    var food = num("food"), tips = num("tips"), other = num("other"), ownh = num("ownh"), ownr = num("ownr"), full = num("full");
    if (!bad && miles > 0 && gas > 0 && mpg <= 0) { bad = "Miles per gallon: enter a number above zero."; form.elements.mpg.setAttribute("aria-invalid", "true"); }
    var visits = 0, billed = 0;
    if (val("visits") === "two") {
      [a, b].forEach(function (h) { if (h > 0) { visits += 1; billed += Math.max(h, min); } });
    } else if (a + b > 0) { visits = 1; billed = Math.max(a + b, min); }
    var perCrew = val("basis") === "crew", hourly = perCrew ? rate : rate * crew;
    var labor = billed * hourly + visits * trip;
    if (!bad && billed > 0 && rate > 0 && !perCrew && crew <= 0) { bad = "Movers on the crew: enter at least 1, or switch the rate to the whole crew."; }
    var gallons = mpg > 0 ? miles / mpg : 0;
    var L = [
      ["Truck rental", days * day + fees, plural(days, "day") + " × " + money(day) + (fees ? " + " + money(fees) + " taxes and fees" : "")],
      ["Mileage charge", miles * permile, plural(miles, "mile") + " × " + money(permile)],
      ["Fuel", gallons * gas, hrs(gallons) + " gallons × $" + (Math.round(gas * 1000) % 10 ? gas.toFixed(3) : gas.toFixed(2))],
      ["Truck coverage", cover, ""],
      ["Dollies and pads", equip, ""],
      ["Boxes and supplies", boxes, ""],
      ["Hired crew", labor, hrs(billed) + " billed hours × " + money(hourly) + (visits * trip ? " + " + money(visits * trip) + " trip fees" : "")],
      ["Food and tips", food + tips, ""],
      ["Anything else", other, ""]
    ];
    var cash = L.reduce(function (t, r) { return t + r[1]; }, 0), time = ownh * ownr;
    var miss = [];
    if (blank("day")) { miss.push("the truck's day rate"); }
    if (miles > 0 && blank("permile")) { miss.push("the per-mile charge (type 0 if there is none)"); }
    if (blank("miles")) { miss.push("miles"); }
    if (blank("gas")) { miss.push("the fuel price"); }
    if (blank("cover")) { miss.push("truck coverage (type 0 if you are declining it)"); }
    if (a + b > 0 && blank("rate")) { miss.push("the crew's rate"); }
    return { bad: bad, lines: L, cash: cash, time: time, total: cash + time, full: full, miss: miss, crew: crew, a: a, b: b, billed: billed, worked: a + b, visits: visits, days: days, miles: miles, min: min };
  }

  function render() {
    var r = compute();
    var err = root.querySelector(".dc-err"), res = root.querySelector(".dc-res");
    err.textContent = r.bad; err.hidden = !r.bad; res.hidden = !!r.bad;
    root.querySelector(".r2-send").disabled = !!r.bad; root.querySelector(".r2-print").disabled = !!r.bad;
    if (r.bad) { return; }
    root.querySelector(".dc-total").textContent = money(r.cash);
    var top = r.lines.filter(function (x) { return x[1] > 0; }).sort(function (x, y) { return y[1] - x[1]; });
    root.querySelector(".dc-words").textContent = !top.length ? "Type in your quotes and the total builds as you go." :
      "The biggest line is " + top[0][0].toLowerCase() + ", " + Math.round(top[0][1] / r.cash * 100) + " percent of the cash total." +
      (r.time > 0 ? " With your own time counted, it comes to " + money(r.total) + "." : "");
    var ul = root.querySelector(".bw-bars"); ul.textContent = "";
    var all = top.slice(); if (r.time > 0) { all.push(["Your own time", r.time, "optional, not in the cash total"]); }
    var max = all.reduce(function (m, x) { return Math.max(m, x[1]); }, 0);
    all.forEach(function (x) {
      var li = el("li"); li.appendChild(el("span", "nm", x[0] + (x[2] ? ": " + x[2] : "")));
      var tr = el("span", "tr"), fl = el("span", "fl"); fl.style.setProperty("--w", (x[1] / max * 100).toFixed(1) + "%");
      tr.appendChild(fl); li.appendChild(tr); li.appendChild(el("span", "pc", money(x[1]))); ul.appendChild(li);
    });
    ul.hidden = !all.length;
    var flags = root.querySelector(".dc-flags"); flags.textContent = "";
    function flag(t) { flags.appendChild(el("li", "", t)); }
    if (r.miss.length) { flag("Still blank, so not in the total: " + r.miss.join("; ") + "."); }
    if (r.billed > r.worked) { flag("The minimum adds " + plural(r.billed - r.worked, "paid hour") + " beyond the " + hrs(r.worked) + " you expect to use. Ask the crew what else they can do in that time."); }
    if (r.full > 0 && r.cash > 0) {
      var d = r.full - r.cash;
      flag(Math.abs(d) < 0.005 ? "Your full-service quote and your cash total are the same." : "Your full-service quote is " + money(Math.abs(d)) + (d > 0 ? " more" : " less") + " than this cash total" +
        (r.time > 0 ? ", and " + money(Math.abs(r.full - r.total)) + (r.full >= r.total ? " more" : " less") + " once your own time is counted" : "") + ".");
    }
    flags.hidden = !flags.firstChild;
    root.setAttribute("data-summary", "DIY move plan: " + (r.days ? "truck for " + plural(r.days, "day") + ", " : "") + (r.miles ? "about " + plural(r.miles, "mile") + ", " : "") +
      (r.worked ? (r.crew ? plural(r.crew, "mover") + ", " : "") + plural(r.a, "hour") + " loading and " + plural(r.b, "hour") + " unloading, " + (r.visits > 1 ? "two separate bookings" : "one booking") : "no crew hours set yet") + ".");
  }
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  render();
})();
