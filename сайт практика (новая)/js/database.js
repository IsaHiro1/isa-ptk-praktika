// Слой работы с базой данных отзывов.
// Один и тот же набор функций работает с двумя хранилищами:
//  • Supabase (облачная PostgreSQL) — если в config.js указан адрес проекта;
//  • IndexedDB (база данных браузера) — запасной вариант без настройки.

const ReviewsDB = (function () {
  const PROJECTS = [
    "Учебные работы по ПК",
    "3D-модели в Blender",
    "Прототип «Сытно»",
    "Прототип «Добрые лапы»",
    "Прототип «Электронная библиотека»",
    "Сайт-портфолио"
  ];

  // Пять тестовых записей (нужны по заданию)
  const SEED = [
    { name: "Айгерим", email: "aigerim.test@example.com", city: "Кызылорда", project: "Прототип «Сытно»", rating: 5, comment: "Очень понятный путь заказа: от выбора блюда до отслеживания курьера всё в пару нажатий.", approved: true, created_at: "2026-11-24T10:15:00Z" },
    { name: "Данияр", email: "daniyar.test@example.com", city: "", project: "3D-модели в Blender", rating: 4, comment: "Робот получился аккуратным, особенно светящиеся глаза. Хотелось бы ещё вид сбоку.", approved: true, created_at: "2026-11-25T14:40:00Z" },
    { name: "Мария", email: "maria.test@example.com", city: "Алматы", project: "Сайт-портфолио", rating: 5, comment: "Удобная навигация по разделам и тёмная тема — читать вечером приятно.", approved: true, created_at: "2026-11-27T18:05:00Z" },
    { name: "Ерлан", email: "erlan.test@example.com", city: "", project: "Учебные работы по ПК", rating: 4, comment: "Таблицы по операционным системам и файловым системам помогли подготовиться к зачёту.", approved: true, created_at: "2026-11-29T09:30:00Z" },
    { name: "Алина", email: "alina.test@example.com", city: "Шымкент", project: "Прототип «Добрые лапы»", rating: 5, comment: "Карточки питомцев тёплые и понятные, форма заявки короткая — всё по делу.", approved: true, created_at: "2026-12-01T12:20:00Z" }
  ];

  const useCloud = typeof SITE_CONFIG !== "undefined" && SITE_CONFIG.SUPABASE_URL && SITE_CONFIG.SUPABASE_KEY;

  /* ---------------- Supabase ---------------- */
  let client = null;
  function loadSupabase() {
    if (client) return Promise.resolve(client);
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = () => {
        client = window.supabase.createClient(SITE_CONFIG.SUPABASE_URL, SITE_CONFIG.SUPABASE_KEY);
        resolve(client);
      };
      s.onerror = () => reject(new Error("Не удалось загрузить библиотеку Supabase"));
      document.head.appendChild(s);
    });
  }
  async function cloud(fn) {
    const db = await loadSupabase();
    const { data, error } = await fn(db);
    if (error) throw new Error(error.message);
    return data;
  }

  /* ---------------- IndexedDB ---------------- */
  let dbPromise = null;
  function openLocal() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("Браузер не поддерживает IndexedDB"));
        return;
      }
      const req = indexedDB.open("portfolio-db", 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        const store = db.createObjectStore("reviews", { keyPath: "id", autoIncrement: true });
        store.createIndex("created_at", "created_at");
        SEED.forEach(r => store.add(r));
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Ошибка открытия базы"));
    });
    return dbPromise;
  }
  async function tx(mode, work) {
    const db = await openLocal();
    return new Promise((resolve, reject) => {
      const t = db.transaction("reviews", mode);
      const store = t.objectStore("reviews");
      let result;
      const req = work(store);
      if (req) req.onsuccess = () => { result = req.result; };
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || new Error("Ошибка базы данных"));
      t.onabort = () => reject(t.error || new Error("Операция отменена"));
    });
  }

  /* ---------------- Публичный интерфейс ---------------- */
  // Для посетителей: только одобренные записи и без e-mail
  async function listPublic() {
    if (useCloud) {
      return cloud(db => db.from("reviews")
        .select("id, name, city, project, rating, comment, created_at")
        .eq("approved", true)
        .order("created_at", { ascending: false }));
    }
    const all = await tx("readonly", s => s.getAll());
    return all
      .filter(r => r.approved)
      .map(({ email, approved, ...publicPart }) => publicPart)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  // Новая запись от посетителя
  async function add(record) {
    const row = {
      name: record.name,
      email: record.email,
      city: record.city || "",
      project: record.project,
      rating: Number(record.rating),
      comment: record.comment
    };
    if (useCloud) {
      return cloud(db => db.from("reviews").insert(row));
    }
    row.approved = record.approved !== undefined ? record.approved : true;
    row.created_at = new Date().toISOString();
    return tx("readwrite", s => s.add(row));
  }

  // Для владельца: все поля
  async function listAll() {
    if (useCloud) {
      return cloud(db => db.from("reviews").select("*").order("created_at", { ascending: false }));
    }
    const all = await tx("readonly", s => s.getAll());
    return all.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async function update(id, fields) {
    if (useCloud) {
      return cloud(db => db.from("reviews").update(fields).eq("id", id));
    }
    const db = await openLocal();
    const current = await new Promise((resolve, reject) => {
      const r = db.transaction("reviews").objectStore("reviews").get(id);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    if (!current) throw new Error("Запись не найдена");
    return tx("readwrite", s => s.put({ ...current, ...fields, id }));
  }

  async function remove(id) {
    if (useCloud) {
      return cloud(db => db.from("reviews").delete().eq("id", id));
    }
    return tx("readwrite", s => s.delete(id));
  }

  /* ---------------- Вход владельца ---------------- */
  async function sha256(text) {
    const bytes = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function signIn(email, password) {
    if (useCloud) {
      const db = await loadSupabase();
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw new Error("Неверный e-mail или пароль");
      return true;
    }
    if (!window.crypto || !crypto.subtle) throw new Error("Браузер не поддерживает проверку пароля");
    const ok = (await sha256(password)) === SITE_CONFIG.LOCAL_ADMIN_HASH;
    if (!ok) throw new Error("Неверный пароль");
    sessionStorage.setItem("portfolio-admin", "1");
    return true;
  }

  async function isSignedIn() {
    if (useCloud) {
      const db = await loadSupabase();
      const { data } = await db.auth.getSession();
      return Boolean(data.session);
    }
    return sessionStorage.getItem("portfolio-admin") === "1";
  }

  async function signOut() {
    if (useCloud) {
      const db = await loadSupabase();
      await db.auth.signOut();
    }
    sessionStorage.removeItem("portfolio-admin");
  }

  return {
    PROJECTS,
    mode: useCloud ? "Supabase (облачная база PostgreSQL)" : "IndexedDB (база данных браузера)",
    isCloud: Boolean(useCloud),
    listPublic, add, listAll, update, remove,
    signIn, isSignedIn, signOut
  };
})();
