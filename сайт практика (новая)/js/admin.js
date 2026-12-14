// Панель владельца: просмотр, добавление, редактирование и удаление записей

const loginBox = document.getElementById("loginBox");
const loginForm = document.getElementById("loginForm");
const loginResult = document.getElementById("loginResult");
const panel = document.getElementById("adminPanel");
const tableBody = document.getElementById("adminRows");
const adminStatus = document.getElementById("adminStatus");
const adminSearch = document.getElementById("adminSearch");
const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const editTitle = document.getElementById("editTitle");
const editResult = document.getElementById("editResult");
const FIELDS = ["name", "email", "city", "project", "rating", "comment"];

let rows = [];
let editingId = null;

document.getElementById("adminMode").textContent = ReviewsDB.mode;
if (!ReviewsDB.isCloud) {
  document.getElementById("emailField").classList.add("hidden");
  loginForm.elements.email.required = false;
}
ReviewsDB.PROJECTS.forEach(p => editForm.elements.project.add(new Option(p, p)));

async function showPanel() {
  loginBox.classList.add("hidden");
  panel.classList.remove("hidden");
  await loadRows();
}

loginForm.addEventListener("submit", async e => {
  e.preventDefault();
  loginResult.className = "alert";
  loginResult.textContent = "";
  try {
    await ReviewsDB.signIn(loginForm.elements.email.value.trim(), loginForm.elements.password.value);
    loginForm.reset();
    await showPanel();
  } catch (error) {
    loginResult.className = "alert error";
    loginResult.textContent = error.message;
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await ReviewsDB.signOut();
  panel.classList.add("hidden");
  loginBox.classList.remove("hidden");
  tableBody.replaceChildren();
});

async function loadRows() {
  adminStatus.className = "alert info";
  adminStatus.textContent = "Загрузка записей…";
  try {
    rows = await ReviewsDB.listAll();
    adminStatus.className = "alert";
    adminStatus.textContent = "";
  } catch (error) {
    rows = [];
    adminStatus.className = "alert error";
    adminStatus.textContent = "Ошибка получения данных: " + error.message;
  }
  renderRows();
}

function cell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

function renderRows() {
  const q = adminSearch.value.trim().toLowerCase();
  const items = rows.filter(r => !q || [r.name, r.email, r.project, r.comment].join(" ").toLowerCase().includes(q));
  document.getElementById("adminCount").textContent = `Записей: ${items.length} из ${rows.length}`;
  tableBody.replaceChildren();
  if (!items.length) {
    const tr = document.createElement("tr");
    const td = cell(rows.length ? "Ничего не найдено" : "В базе пока нет записей");
    td.colSpan = 7;
    tr.appendChild(td);
    tableBody.appendChild(tr);
    return;
  }
  items.forEach(r => {
    const tr = document.createElement("tr");
    const status = cell(r.approved ? "показан" : "скрыт");
    status.className = r.approved ? "status-on" : "status-off";
    const actions = document.createElement("td");
    actions.className = "actions";
    const mk = (text, cls, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-small " + cls;
      b.textContent = text;
      b.addEventListener("click", fn);
      actions.appendChild(b);
    };
    mk("Изменить", "btn-secondary", () => openEditor(r));
    mk(r.approved ? "Скрыть" : "Показать", "btn-secondary", () => save(r.id, { approved: !r.approved }));
    mk("Удалить", "btn-danger", () => removeRow(r));
    tr.append(
      cell(new Date(r.created_at).toLocaleDateString("ru-RU")),
      cell(r.name + (r.city ? ", " + r.city : "")),
      cell(r.email),
      cell(r.project),
      cell("★".repeat(r.rating)),
      status,
      actions
    );
    tr.children[3].title = r.comment;
    tableBody.appendChild(tr);
  });
}

async function save(id, fields) {
  try {
    await ReviewsDB.update(id, fields);
    adminStatus.className = "alert success";
    adminStatus.textContent = "Изменения сохранены.";
    await loadRows();
    adminStatus.className = "alert success";
    adminStatus.textContent = "Изменения сохранены.";
  } catch (error) {
    adminStatus.className = "alert error";
    adminStatus.textContent = "Не удалось сохранить: " + error.message;
  }
}

async function removeRow(r) {
  if (!window.confirm(`Удалить отзыв «${r.name}» без возможности восстановления?`)) return;
  try {
    await ReviewsDB.remove(r.id);
    await loadRows();
    adminStatus.className = "alert success";
    adminStatus.textContent = "Запись удалена.";
  } catch (error) {
    adminStatus.className = "alert error";
    adminStatus.textContent = "Не удалось удалить: " + error.message;
  }
}

function openEditor(r) {
  editingId = r ? r.id : null;
  editTitle.textContent = r ? "Редактирование записи" : "Новая запись";
  editForm.reset();
  ReviewValidation.clear(editForm);
  editResult.className = "alert";
  editResult.textContent = "";
  if (r) {
    ["name", "email", "city", "project", "comment"].forEach(f => { editForm.elements[f].value = r[f] || ""; });
    const radio = editForm.querySelector(`input[name="rating"][value="${r.rating}"]`);
    if (radio) radio.checked = true;
    editForm.elements.approved.checked = Boolean(r.approved);
  } else {
    editForm.elements.approved.checked = true;
  }
  editModal.classList.add("open");
  editForm.elements.name.focus();
}

document.getElementById("addBtn").addEventListener("click", () => openEditor(null));
document.getElementById("reloadBtn").addEventListener("click", loadRows);
adminSearch.addEventListener("input", renderRows);

editForm.addEventListener("submit", async e => {
  e.preventDefault();
  const { ok, data } = ReviewValidation.check(editForm, FIELDS);
  if (!ok) {
    editResult.className = "alert error";
    editResult.textContent = "Исправьте отмеченные поля.";
    return;
  }
  data.rating = Number(data.rating);
  data.approved = editForm.elements.approved.checked;
  try {
    if (editingId === null) {
      await ReviewsDB.add(data);
    } else {
      await ReviewsDB.update(editingId, data);
    }
    editModal.classList.remove("open");
    await loadRows();
    adminStatus.className = "alert success";
    adminStatus.textContent = editingId === null ? "Запись добавлена." : "Запись обновлена.";
  } catch (error) {
    editResult.className = "alert error";
    editResult.textContent = "Ошибка: " + error.message;
  }
});

ReviewsDB.isSignedIn().then(signed => { if (signed) showPanel(); }).catch(() => {});
