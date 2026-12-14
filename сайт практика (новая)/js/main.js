// Общие функции для всех страниц портфолио

// 1. Меню на телефоне
const nav = document.querySelector(".nav");
const menuBtn = document.querySelector(".menu-btn");
if (nav && menuBtn) {
  menuBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });
}

// 2. Переключение светлой и тёмной темы (выбор запоминается)
const themeBtn = document.querySelector(".theme-btn");
function updateThemeButton() {
  if (!themeBtn) return;
  const isDark = document.documentElement.dataset.theme === "dark";
  themeBtn.textContent = isDark ? "☼" : "☾";
  themeBtn.setAttribute("aria-label", isDark ? "Включить светлую тему" : "Включить тёмную тему");
  themeBtn.title = themeBtn.getAttribute("aria-label");
}
if (themeBtn) {
  updateThemeButton();
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* без сохранения */ }
    updateThemeButton();
  });
}

// 3. Кнопка «наверх»
const toTop = document.createElement("button");
toTop.className = "to-top";
toTop.type = "button";
toTop.title = "Наверх";
toTop.setAttribute("aria-label", "Наверх");
toTop.textContent = "↑";
document.body.appendChild(toTop);
toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
window.addEventListener("scroll", () => toTop.classList.toggle("show", window.scrollY > 600));

// 4. Увеличение картинок по клику
const lightbox = document.createElement("div");
lightbox.className = "lightbox";
lightbox.innerHTML = "<img alt=''>";
document.body.appendChild(lightbox);
document.querySelectorAll("figure img").forEach(img => {
  img.addEventListener("click", () => {
    const big = lightbox.querySelector("img");
    big.src = img.dataset.full || img.src;
    big.alt = img.alt;
    lightbox.classList.add("open");
  });
});
lightbox.addEventListener("click", () => lightbox.classList.remove("open"));

// 5. Вкладки: <div data-tabs> с кнопками .tab-btn[data-tab] и панелями .tab-panel[id]
document.querySelectorAll("[data-tabs]").forEach(box => {
  const buttons = box.querySelectorAll(".tab-btn");
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      buttons.forEach(b => {
        const active = b === btn;
        b.setAttribute("aria-selected", String(active));
        const panel = document.getElementById(b.dataset.tab);
        if (panel) panel.hidden = !active;
      });
    });
  });
});

// 6. Показ и скрытие содержимого (раскрывающиеся блоки)
document.querySelectorAll(".acc-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const body = document.getElementById(btn.getAttribute("aria-controls"));
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    if (body) body.hidden = open;
  });
});
const toggleAll = document.querySelector("[data-toggle-all]");
if (toggleAll) {
  toggleAll.addEventListener("click", () => {
    const btns = document.querySelectorAll(".acc-btn");
    const anyClosed = [...btns].some(b => b.getAttribute("aria-expanded") !== "true");
    btns.forEach(b => {
      b.setAttribute("aria-expanded", String(anyClosed));
      const body = document.getElementById(b.getAttribute("aria-controls"));
      if (body) body.hidden = !anyClosed;
    });
    toggleAll.textContent = anyClosed ? "Свернуть всё" : "Раскрыть всё";
  });
}

// 7. Модальные окна: кнопка [data-modal="id"] открывает .modal#id
function closeModal(modal) {
  modal.classList.remove("open");
  if (modal._opener) modal._opener.focus();
}
document.querySelectorAll("[data-modal]").forEach(btn => {
  btn.addEventListener("click", () => {
    const modal = document.getElementById(btn.dataset.modal);
    if (!modal) return;
    modal._opener = btn;
    modal.classList.add("open");
    const close = modal.querySelector(".modal-close");
    if (close) close.focus();
  });
});
document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", e => {
    if (e.target === modal || e.target.closest(".modal-close")) closeModal(modal);
  });
});

document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  lightbox.classList.remove("open");
  document.querySelectorAll(".modal.open").forEach(closeModal);
});

// 8. Плавное появление карточек и блоков при прокрутке
const revealTargets = document.querySelectorAll(".panel, .stat, section.block, .project, .section-head, .cards, .code-grid, .accordion, .exhibit");
if ("IntersectionObserver" in window && revealTargets.length) {
  document.documentElement.classList.add("js-reveal");
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("shown");
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -40px 0px" });
  revealTargets.forEach(el => { el.classList.add("reveal"); io.observe(el); });
}

// 9. Подсветка текущего раздела в оглавлении работы
const tocLinks = [...document.querySelectorAll(".toc a[href^='#']")];
if (tocLinks.length && "IntersectionObserver" in window) {
  const byId = new Map(tocLinks.map(a => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      tocLinks.forEach(a => a.classList.remove("current"));
      const link = byId.get(entry.target.id);
      if (link) link.classList.add("current");
    });
  }, { rootMargin: "-20% 0px -70% 0px" });
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
}

// 10. Полоса прогресса прокрутки
const progressBar = document.getElementById("progress");
if (progressBar) {
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();
}

// 11. Поиск по всему сайту (Ctrl+K или «/»): страницы, учебные работы и их результаты
const SITE_PAGES = [
  { href: "index.html", title: "Главная", text: "Кто я, зачем это портфолио, разделы сайта", tags: "hiro базарбай ислам о себе главная" },
  { href: "works.html", title: "Каталог учебных работ", text: "Все работы по темам, поиск и фильтр", tags: "работы каталог темы фильтр" },
  { href: "models.html", title: "Работы в Blender", text: "Робот, домик с деревом и ракета", tags: "blender 3d модели рендер робот домик ракета" },
  { href: "figma.html", title: "Прототипы в Figma", text: "Сытно, Добрые лапы, Электронная библиотека", tags: "figma прототип сытно добрые лапы библиотека экраны" },
  { href: "ux.html", title: "Принципы UX/UI", text: "Восемь принципов и где я их применил", tags: "ux ui иерархия контраст навигация адаптивность" },
  { href: "tech.html", title: "HTML, CSS и JavaScript", text: "Элементы, свойства и функции этого сайта", tags: "html css javascript код элементы свойства" },
  { href: "feedback.html", title: "Отзывы", text: "Форма, база данных, поиск и сортировка отзывов", tags: "отзывы форма база данных оценка" },
  { href: "admin.html", title: "Панель владельца", text: "Просмотр, добавление, изменение и удаление отзывов", tags: "админ владелец вход управление" }
];
(function () {
  const btn = document.querySelector(".search-btn");
  const dlg = document.createElement("dialog");
  dlg.className = "palette";
  dlg.setAttribute("aria-label", "Поиск по сайту");
  dlg.innerHTML = `
    <form method="dialog" class="palette-box" role="search">
      <label class="sr-only" for="paletteInput">Что найти на сайте</label>
      <input id="paletteInput" type="search" autocomplete="off" placeholder="Найти работу, тему или страницу…">
      <ul class="palette-list" id="paletteList" role="listbox" aria-label="Результаты"></ul>
      <p class="palette-foot"><kbd>↑</kbd><kbd>↓</kbd> выбрать <kbd>Enter</kbd> открыть <kbd>Esc</kbd> закрыть</p>
    </form>`;
  document.body.appendChild(dlg);
  const input = dlg.querySelector("input");
  const list = dlg.querySelector("ul");
  let items = [], active = 0;

  function index() {
    const works = typeof WORKS !== "undefined" ? WORKS.map(w => ({
      href: w.href, title: w.title, text: w.text,
      tags: [w.tags, (w.results || []).join(" ")].join(" "), kind: "Работа"
    })) : [];
    return SITE_PAGES.map(p => ({ ...p, kind: "Страница" })).concat(works);
  }
  function draw() {
    const q = input.value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    items = index()
      .map(it => {
        const hay = (it.title + " " + it.text + " " + it.tags).toLowerCase();
        const score = words.reduce((s, w) => s + (it.title.toLowerCase().includes(w) ? 3 : hay.includes(w) ? 1 : -99), 0);
        return { it, score: words.length ? score : 0 };
      })
      .filter(r => r.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map(r => r.it);
    active = 0;
    list.innerHTML = "";
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "palette-empty";
      li.textContent = "Ничего не нашлось. Попробуйте другое слово: «Blender», «пароль», «Windows».";
      list.appendChild(li);
      return;
    }
    items.forEach((it, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.id = "pal-" + i;
      const a = document.createElement("a");
      a.href = it.href;
      const t = document.createElement("b"); t.textContent = it.title;
      const d = document.createElement("span"); d.textContent = it.text;
      const k = document.createElement("small"); k.textContent = it.kind;
      a.append(k, t, d);
      li.appendChild(a);
      li.addEventListener("pointermove", () => mark(i));
      list.appendChild(li);
    });
    mark(0);
  }
  function mark(i) {
    active = i;
    [...list.children].forEach((li, n) => li.setAttribute("aria-selected", String(n === i)));
    input.setAttribute("aria-activedescendant", "pal-" + i);
    const el = list.children[i];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }
  function open() {
    if (dlg.open) return;
    input.value = "";
    draw();
    dlg.showModal();
    input.focus();
  }
  input.addEventListener("input", draw);
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); if (items.length) mark((active + 1) % items.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); if (items.length) mark((active - 1 + items.length) % items.length); }
    if (e.key === "Enter") { e.preventDefault(); if (items[active]) location.href = items[active].href; }
    if (e.key === "Escape") { e.preventDefault(); dlg.close(); }
  });
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  if (btn) btn.addEventListener("click", open);
  document.addEventListener("keydown", e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); open(); }
  });
})();

// 12. Включение и выключение 3D (для слабых компьютеров), выбор запоминается
const toggle3d = document.querySelector(".fx-btn");
if (toggle3d) {
  const isOff = () => document.documentElement.classList.contains("no-3d");
  const sync = () => {
    toggle3d.setAttribute("aria-pressed", String(!isOff()));
    toggle3d.title = isOff() ? "Включить 3D" : "Выключить 3D";
  };
  sync();
  toggle3d.addEventListener("click", () => {
    const next = isOff() ? "on" : "off";
    try { localStorage.setItem("hiro-3d", next); } catch (e) { /* без хранилища */ }
    location.reload();
  });
}

// 13. Видео на фоне шапки раздела: играет только пока видно, есть кнопка паузы.
// При «уменьшении движения» и на узких экранах видео не запускается — остаётся постер.
document.querySelectorAll(".hero-bg video").forEach(video => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = window.matchMedia("(max-width: 640px)").matches;
  const hero = video.closest(".hero");
  let userPaused = false;
  if (still || narrow) { video.removeAttribute("autoplay"); video.pause(); return; }

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "video-toggle";
  const sync = () => {
    const playing = !video.paused;
    btn.setAttribute("aria-pressed", String(!playing));
    btn.setAttribute("aria-label", playing ? "Остановить фоновое видео" : "Запустить фоновое видео");
    btn.textContent = playing ? "Пауза" : "Видео";
  };
  btn.addEventListener("click", () => {
    if (video.paused) { userPaused = false; video.play().catch(() => {}); }
    else { userPaused = true; video.pause(); }
  });
  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  if (hero) hero.appendChild(btn);
  sync();

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !userPaused) video.play().catch(() => {});
      else if (!e.isIntersecting) video.pause();
    }).observe(video);
  }
});
