// Каталог учебных работ: поиск по названию, фильтр по разделам, счётчик

const worksBox = document.getElementById("worksList");
const worksSearch = document.getElementById("worksSearch");
const worksCount = document.getElementById("worksCount");
const chipsBox = document.getElementById("groupChips");
let activeGroup = "all";

// Кнопки-фильтры по разделам
const allChip = document.createElement("button");
allChip.type = "button";
allChip.className = "chip active";
allChip.dataset.group = "all";
allChip.textContent = "Все разделы";
chipsBox.appendChild(allChip);
WORK_GROUPS.forEach(g => {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "chip";
  chip.dataset.group = g.id;
  chip.textContent = g.title;
  chipsBox.appendChild(chip);
});
chipsBox.addEventListener("click", e => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  activeGroup = chip.dataset.group;
  chipsBox.querySelectorAll(".chip").forEach(c => {
    c.classList.toggle("active", c === chip);
    c.setAttribute("aria-pressed", String(c === chip));
  });
  renderWorks();
});

let rowNumber = 0;
function makeRow(work) {
  rowNumber += 1;
  const li = document.createElement("li");
  const row = document.createElement("a");
  row.className = "row";
  row.href = work.href;
  const idx = document.createElement("span");
  idx.className = "idx";
  idx.textContent = String(rowNumber).padStart(2, "0");
  const main = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = work.title;
  const text = document.createElement("p");
  text.textContent = work.text;
  main.append(title, text);
  const list = document.createElement("ul");
  work.results.forEach(r => {
    const item = document.createElement("li");
    item.textContent = r;
    list.appendChild(item);
  });
  const go = document.createElement("span");
  go.className = "go";
  go.setAttribute("aria-hidden", "true");
  go.textContent = "→";
  row.append(main, list, go);
  li.appendChild(row);
  return li;
}

function renderWorks() {
  const q = worksSearch.value.trim().toLowerCase();
  const found = WORKS.filter(w =>
    (activeGroup === "all" || w.group === activeGroup) &&
    (!q || (w.title + " " + w.text + " " + w.results.join(" ") + " " + w.tags).toLowerCase().includes(q))
  );
  worksCount.textContent = `Найдено работ: ${found.length} из ${WORKS.length}`;
  worksBox.replaceChildren();
  rowNumber = 0;
  if (!found.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Ничего не найдено. Попробуйте другое слово, например «Windows», «пароль» или «Blender».";
    worksBox.appendChild(empty);
    return;
  }
  WORK_GROUPS.forEach(g => {
    const items = found.filter(w => w.group === g.id);
    if (!items.length) return;
    const section = document.createElement("section");
    section.className = "theme-group";
    section.id = g.id;
    const h2 = document.createElement("h2");
    const count = document.createElement("small");
    count.textContent = `${items.length} ${items.length === 1 ? "работа" : items.length < 5 ? "работы" : "работ"}`;
    h2.append(g.title + " ", count);
    const lead = document.createElement("p");
    lead.textContent = g.lead;
    const grid = document.createElement("ul");
    grid.className = "row-list";
    items.forEach(w => grid.appendChild(makeRow(w)));
    section.append(h2, lead, grid);
    worksBox.appendChild(section);
  });
}

worksSearch.addEventListener("input", renderWorks);
// Открытие сразу нужного раздела по ссылке вида works.html#safety
function openFromHash() {
  const id = location.hash.slice(1);
  const chip = chipsBox.querySelector(`[data-group="${id}"]`) || allChip;
  chip.click();
}
window.addEventListener("hashchange", openFromHash);
openFromHash();
