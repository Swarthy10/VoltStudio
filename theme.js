"use strict";
(() => {
  const button = document.getElementById("themeToggle");
  if (!button) return;
  function applyTheme(theme) {
    const light = theme === "light";
    document.documentElement.dataset.theme = light ? "light" : "dark";
    button.setAttribute("aria-pressed", String(light));
    button.title = light ? "Koyu temaya geç" : "Açık temaya geç";
  }
  applyTheme(document.documentElement.dataset.theme);
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem("voltstudio-theme", next); } catch {}
  });
})();
