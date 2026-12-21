/* Round 2 tools: "use this result" hand-off into the quote form, and print buttons.
   Nothing is sent anywhere here; the visitor still reviews and submits the form (lead.js). */
(function () {
  "use strict";
  function pick(sel, v) {
    if (!sel || !v) { return; }
    for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].text === v) { sel.selectedIndex = i; return; } }
  }
  Array.prototype.forEach.call(document.querySelectorAll(".r2-send"), function (b) {
    b.addEventListener("click", function () {
      var tool = b.closest(".r2-tool");
      var q = document.querySelector("#quote form[data-lead]");
      if (!tool || !q) { location.href = "#quote"; return; }
      if (q.elements.notes) { q.elements.notes.value = (tool.getAttribute("data-summary") || "").slice(0, 600); }
      pick(q.elements.home_size, tool.getAttribute("data-size"));
      var card = document.getElementById("quote");
      var tip = card && card.querySelector(".r2-prefilled"); if (tip) { tip.hidden = false; }
      var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (card) { card.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); }
      if (q.elements.name) { setTimeout(function () { q.elements.name.focus({ preventScroll: true }); }, 350); }
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".r2-print"), function (b) {
    b.addEventListener("click", function () { window.print(); });
  });
})();
