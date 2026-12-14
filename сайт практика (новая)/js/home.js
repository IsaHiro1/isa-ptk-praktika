// Главная страница

// 1. Счётчики считаются из каталога работ (works-data.js), числа «докручиваются» при появлении
const counters = {
  works: WORKS.filter(w => !["design", "web"].includes(w.group)).length,
  groups: WORK_GROUPS.length,
  models: 3,
  prototypes: 3
};
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function runCounter(el) {
  const target = counters[el.dataset.count] || 0;
  if (reduce) { el.textContent = target; return; }
  const start = performance.now();
  const dur = 1100;
  const tick = now => {
    const k = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const countEls = document.querySelectorAll("[data-count]");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { runCounter(e.target); io.unobserve(e.target); }
  }), { threshold: 0.6 });
  countEls.forEach(el => io.observe(el));
} else {
  countEls.forEach(runCounter);
}

// 2. Скролл-история: 4 главы, текст и точки меняются по мере прокрутки
const story = document.getElementById("story");
if (story) {
  const chapters = [...story.querySelectorAll(".chapter")];
  const dots = [...story.querySelectorAll(".story-dots button")];
  let current = -1;
  function setChapter(i) {
    if (i === current) return;
    current = i;
    chapters.forEach((c, n) => {
      c.classList.toggle("is-active", n === i);
      c.inert = n !== i;
    });
    dots.forEach((d, n) => d.setAttribute("aria-current", n === i ? "step" : "false"));
    story.style.setProperty("--chapter", chapters[i].dataset.light);
    story.dataset.light = chapters[i].dataset.light;
  }
  function onScroll() {
    const r = story.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    const p = Math.min(0.999, Math.max(0, -r.top / total));
    setChapter(Math.floor(p * chapters.length));
    story.style.setProperty("--p", p.toFixed(3));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
  // Точки справа — переход к главе
  dots.forEach((d, n) => d.addEventListener("click", () => {
    const top = story.offsetTop + (story.offsetHeight - window.innerHeight) * (n + 0.5) / chapters.length;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }));
}

// 3. Список разделов: при наведении рядом с курсором появляется превью
const preview = document.querySelector(".index-preview");
const indexRows = document.querySelectorAll(".index-list a[data-img]");
if (preview && indexRows.length && window.matchMedia("(hover: hover)").matches) {
  const img = preview.querySelector("img");
  let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
  const follow = () => {
    cx += (x - cx) * 0.18;
    cy += (y - cy) * 0.18;
    preview.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    raf = requestAnimationFrame(follow);
  };
  indexRows.forEach(row => {
    row.addEventListener("pointerenter", e => {
      img.src = row.dataset.img;
      img.alt = "";
      x = cx = e.clientX; y = cy = e.clientY;
      preview.classList.add("show");
      if (!raf) raf = requestAnimationFrame(follow);
    });
    row.addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; });
    row.addEventListener("pointerleave", () => {
      preview.classList.remove("show");
      cancelAnimationFrame(raf); raf = 0;
    });
  });
}

// 4. Вдохновение: каждый арт отдельно.
//    При появлении на экране картинка «проявляется»; по нажатию она перелетает
//    из своего места на весь экран, а текст выезжает слово за словом.
const scenes = [...document.querySelectorAll(".insp-scene")];
if (scenes.length) {
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { threshold: 0.25 });
    scenes.forEach(s => { s.classList.add("will-in"); io.observe(s); });
  }

  const viewer = document.createElement("dialog");
  viewer.className = "insp-viewer";
  viewer.innerHTML = `
    <div class="iv-stage">
      <img class="iv-img" alt="">
      <div class="iv-text">
        <p class="iv-count"></p>
        <h3 class="iv-title"></h3>
        <p class="iv-body"></p>
        <div class="iv-nav">
          <button type="button" class="btn-ghost iv-prev">Предыдущий</button>
          <button type="button" class="btn-ghost iv-next">Следующий</button>
        </div>
      </div>
      <button type="button" class="iv-close" aria-label="Закрыть">✕</button>
    </div>`;
  document.body.appendChild(viewer);
  const vImg = viewer.querySelector(".iv-img");
  const vTitle = viewer.querySelector(".iv-title");
  const vBody = viewer.querySelector(".iv-body");
  const vCount = viewer.querySelector(".iv-count");
  let index = 0, opener = null;

  // Разбиваем текст на слова, каждое слово выезжает снизу со своей задержкой
  function words(el, text, startDelay) {
    el.textContent = "";
    text.split(" ").forEach((w, i) => {
      const outer = document.createElement("span");
      outer.className = "w";
      const inner = document.createElement("span");
      inner.textContent = w;
      inner.style.animationDelay = (startDelay + i * 0.035).toFixed(3) + "s";
      outer.appendChild(inner);
      el.append(outer, " ");
    });
  }

  function fill(i) {
    index = (i + scenes.length) % scenes.length;
    const sc = scenes[index];
    const img = sc.querySelector("img");
    vImg.src = img.src;
    vImg.alt = img.alt;
    vCount.textContent = `Вдохновение ${index + 1} из ${scenes.length}`;
    words(vTitle, sc.querySelector("h3").textContent, 0.25);
    words(vBody, sc.querySelector(".insp-text").textContent, 0.45);
    viewer.classList.remove("text-in");
    void viewer.offsetWidth;            // перезапуск анимации текста
    viewer.classList.add("text-in");
  }

  // FLIP: картинка летит из карточки в своё место в окне
  function flyFrom(fromRect) {
    if (reduce || !fromRect || !vImg.animate) return;
    const to = vImg.getBoundingClientRect();
    if (!to.width) return;
    const dx = fromRect.left - to.left, dy = fromRect.top - to.top;
    const sx = fromRect.width / to.width, sy = fromRect.height / to.height;
    vImg.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: "22px" },
      { transform: "none", borderRadius: "18px" }
    ], { duration: 750, easing: "cubic-bezier(.16, 1, .3, 1)" });
  }

  function open(i, btn) {
    opener = btn;
    fill(i);
    viewer.showModal();
    viewer.classList.add("is-open");
    const from = scenes[i].querySelector("img").getBoundingClientRect();
    requestAnimationFrame(() => flyFrom(from));
  }
  function close() {
    if (!viewer.open) return;
    const back = scenes[index].querySelector("img").getBoundingClientRect();
    const to = vImg.getBoundingClientRect();
    viewer.classList.remove("is-open", "text-in");
    const done = () => { viewer.close(); if (opener) opener.focus(); };
    if (reduce || !vImg.animate || !to.width) { done(); return; }
    vImg.animate([
      { transform: "none" },
      { transform: `translate(${back.left - to.left}px, ${back.top - to.top}px) scale(${back.width / to.width}, ${back.height / to.height})` }
    ], { duration: 450, easing: "cubic-bezier(.7, 0, .84, 0)", fill: "forwards" }).onfinish = () => {
      done();
      vImg.getAnimations().forEach(a => a.cancel());
    };
  }
  function step(d) {
    fill(index + d);
    if (!reduce && vImg.animate) vImg.animate([{ opacity: 0, transform: `translateX(${d * 40}px)` }, { opacity: 1, transform: "none" }], { duration: 450, easing: "ease-out" });
  }

  scenes.forEach((sc, i) => sc.querySelector(".insp-open").addEventListener("click", e => open(i, e.currentTarget)));
  viewer.querySelector(".iv-close").addEventListener("click", close);
  viewer.querySelector(".iv-prev").addEventListener("click", () => step(-1));
  viewer.querySelector(".iv-next").addEventListener("click", () => step(1));
  viewer.addEventListener("cancel", e => { e.preventDefault(); close(); });   // Esc
  viewer.addEventListener("click", e => { if (e.target === viewer) close(); });
  viewer.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
}
