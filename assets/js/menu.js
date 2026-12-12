// Fold-away menu on phones: the Menu button opens and closes the page links.
(function () {
  var btn = document.querySelector(".menu-toggle");
  var menu = document.getElementById("site-menu");
  if (!btn || !menu) return;
  document.documentElement.classList.add("js");
  btn.addEventListener("click", function () {
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    menu.classList.toggle("open", !open);
  });
})();
