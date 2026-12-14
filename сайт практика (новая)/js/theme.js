// Тема и 3D ставятся до отрисовки страницы: по умолчанию тёмная тема и 3D включено, выбор запоминается
(function () {
  let theme = null, fx = null;
  try { theme = localStorage.getItem("theme"); fx = localStorage.getItem("hiro-3d"); } catch (e) { /* хранилище недоступно */ }
  const root = document.documentElement;
  root.dataset.theme = theme === "light" ? "light" : "dark";
  if (fx === "off") root.classList.add("no-3d");
})();
