// Страница отзывов: форма → база данных → автоматический вывод карточек

const form = document.getElementById("reviewForm");
const formResult = document.getElementById("formResult");
const listBox = document.getElementById("reviewsList");
const listStatus = document.getElementById("listStatus");
const searchInput = document.getElementById("reviewSearch");
const projectFilter = document.getElementById("projectFilter");
const sortSelect = document.getElementById("reviewSort");
const refreshBtn = document.getElementById("refreshBtn");
const FIELDS = ["name", "email", "city", "project", "rating", "comment"];

let reviews = [];

// Списки работ в форме и в фильтре
ReviewsDB.PROJECTS.forEach(p => {
  form.elements.project.add(new Option(p, p));
  projectFilter.add(new Option(p, p));
});
document.getElementById("dbMode").textContent = ReviewsDB.mode;

// Счётчик символов отзыва
const comment = form.elements.comment;
const counter = document.getElementById("commentCounter");
comment.addEventListener("input", () => { counter.textContent = `${comment.value.length} / 1000`; });

// Проверка поля сразу после того, как его покинули
FIELDS.forEach(name => {
  const el = form.querySelector(`[name="${name}"]`);
  if (el && name !== "rating") {
    el.addEventListener("blur", () => { if (el.value.trim()) ReviewValidation.check(form, [name]); });
  }
});

// Отправка формы
form.addEventListener("submit", async event => {
  event.preventDefault();
  formResult.className = "alert";
  formResult.textContent = "";
  const { ok, data } = ReviewValidation.check(form, FIELDS);
  if (!ok) {
    formResult.className = "alert error";
    formResult.textContent = "Заполните обязательные поля правильно — они подсвечены красным.";
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Сохраняю…";
  try {
    await ReviewsDB.add(data);
    formResult.className = "alert success";
    formResult.textContent = `Спасибо, ${data.name}! Отзыв сохранён в базе данных и уже появился в списке.`;
    form.reset();
    ReviewValidation.clear(form);
    counter.textContent = "0 / 1000";
    await loadReviews();
  } catch (error) {
    console.warn(error);
    formResult.className = "alert error";
    formResult.textContent = "Не удалось сохранить отзыв: " + error.message + ". Попробуйте ещё раз.";
  } finally {
    button.disabled = false;
    button.textContent = "Отправить отзыв";
  }
});

// Получение данных из базы
async function loadReviews() {
  listStatus.className = "alert info";
  listStatus.textContent = "Загружаю отзывы из базы данных…";
  try {
    reviews = await ReviewsDB.listPublic();
    listStatus.textContent = "";
    listStatus.className = "alert";
  } catch (error) {
    console.warn(error);
    reviews = [];
    listStatus.className = "alert error";
    listStatus.textContent = "Ошибка получения данных: " + error.message;
  }
  render();
}

// Обработка данных: поиск, фильтр, сортировка
function getVisible() {
  const query = searchInput.value.trim().toLowerCase();
  const project = projectFilter.value;
  const result = reviews.filter(r => {
    const text = (r.name + " " + r.comment + " " + (r.city || "")).toLowerCase();
    return (!query || text.includes(query)) && (project === "all" || r.project === project);
  });
  const sorters = {
    new: (a, b) => b.created_at.localeCompare(a.created_at),
    old: (a, b) => a.created_at.localeCompare(b.created_at),
    best: (a, b) => b.rating - a.rating || b.created_at.localeCompare(a.created_at),
    worst: (a, b) => a.rating - b.rating || b.created_at.localeCompare(a.created_at),
    name: (a, b) => a.name.localeCompare(b.name, "ru")
  };
  return result.sort(sorters[sortSelect.value]);
}

// Статистика: количество, средняя оценка, самая обсуждаемая работа
function renderStats(items) {
  const count = items.length;
  const avg = count ? items.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  const byProject = {};
  items.forEach(r => { byProject[r.project] = (byProject[r.project] || 0) + 1; });
  const top = Object.entries(byProject).sort((a, b) => b[1] - a[1])[0];
  const fives = items.filter(r => r.rating === 5).length;
  document.getElementById("statCount").textContent = count;
  document.getElementById("statAvg").textContent = count ? avg.toFixed(1) : "—";
  document.getElementById("statFive").textContent = count ? Math.round(fives / count * 100) + "%" : "—";
  document.getElementById("statTop").textContent = top ? top[0] : "—";
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

// Автоматическое создание карточек
function render() {
  const items = getVisible();
  renderStats(items);
  listBox.replaceChildren();
  if (!reviews.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Отзывов пока нет — станьте первым!";
    listBox.appendChild(empty);
    return;
  }
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "По вашему запросу ничего не найдено. Измените поиск или фильтр.";
    listBox.appendChild(empty);
    return;
  }
  items.forEach(r => {
    const card = document.createElement("article");
    card.className = "review";
    const ava = document.createElement("div");
    ava.className = "ava";
    ava.setAttribute("aria-hidden", "true");
    ava.textContent = r.name.trim().charAt(0).toUpperCase();
    const head = document.createElement("header");
    const name = document.createElement("h3");
    name.textContent = r.name + (r.city ? ", " + r.city : "");
    const stars = document.createElement("span");
    stars.className = "stars";
    stars.textContent = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
    stars.setAttribute("aria-label", `Оценка ${r.rating} из 5`);
    head.append(name, stars);
    const tag = document.createElement("div");
    tag.className = "project-tag";
    tag.textContent = r.project;
    const text = document.createElement("p");
    text.textContent = r.comment;
    const date = document.createElement("time");
    date.dateTime = r.created_at;
    date.textContent = formatDate(r.created_at);
    card.append(ava, head, tag, text, date);
    listBox.appendChild(card);
  });
}

[searchInput, projectFilter, sortSelect].forEach(el => el.addEventListener("input", render));
refreshBtn.addEventListener("click", loadReviews);
loadReviews();
