// Applies the saved light/dark mode before the app renders, so the page never flashes the wrong colours.
(function () {
  var mode = "dark";
  try {
    var saved = localStorage.getItem("eventhub-mode");
    if (saved === "light" || saved === "dark") mode = saved;
    else if (saved === "system" && window.matchMedia) mode = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  } catch (e) {}
  document.documentElement.classList.add(mode);
  document.documentElement.style.colorScheme = mode;
})();
