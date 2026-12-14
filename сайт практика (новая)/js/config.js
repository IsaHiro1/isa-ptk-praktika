// Настройки подключения к базе данных.
// 1) Пока SUPABASE_URL пустой — отзывы хранятся в встроенной базе браузера (IndexedDB).
// 2) После создания проекта на supabase.com вставьте сюда Project URL и Publishable key
//    (см. database/setup.sql и README.md) — сайт сам переключится на облачную базу.
// Никогда не вставляйте сюда пароль базы данных или ключ service_role!
const SITE_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_KEY: "",
  // SHA-256 от пароля владельца для локального режима. Сам пароль сюда не пишите.
  LOCAL_ADMIN_HASH: "8867004e8932a704e46eca972e111747c2e159d50d9618dc606c08f8421eb7f9"
};
