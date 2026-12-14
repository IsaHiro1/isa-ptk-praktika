// Прототипы Figma загружаются только по нажатию — страница открывается быстро
document.querySelectorAll("[data-load-embed]").forEach(btn => {
  btn.addEventListener("click", () => {
    const box = btn.closest(".embed");
    const frame = document.createElement("iframe");
    frame.src = box.dataset.embed;
    frame.title = "Интерактивный прототип Figma";
    frame.allowFullscreen = true;
    frame.loading = "lazy";
    box.replaceChildren(frame);
  });
});
