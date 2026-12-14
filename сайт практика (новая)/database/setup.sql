-- База данных отзывов для сайта-портфолио (Supabase / PostgreSQL)
-- Выполнить один раз: Supabase → SQL Editor → New query → вставить → Run.
-- Перед запуском замените owner@example.com на e-mail владельца сайта
-- (тот же e-mail, под которым вы создадите пользователя в Authentication → Users).

create table if not exists reviews (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(name) between 2 and 60),
  email      text not null check (char_length(email) between 5 and 254),
  city       text default '' check (char_length(city) <= 60),
  project    text not null,
  rating     integer not null check (rating between 1 and 5),
  comment    text not null check (char_length(comment) between 10 and 1000),
  approved   boolean not null default true,
  created_at timestamptz not null default now()
);

alter table reviews enable row level security;

-- Посетители: могут добавить отзыв
create policy "Посетители добавляют отзывы" on reviews
  for insert to anon, authenticated
  with check (approved = true);

-- Посетители: видят только показанные отзывы
create policy "Посетители читают показанные отзывы" on reviews
  for select to anon
  using (approved = true);

-- E-mail посетителей не отдаётся наружу: анониму разрешены только эти столбцы
revoke select on reviews from anon;
grant select (id, name, city, project, rating, comment, approved, created_at) on reviews to anon;

-- Владелец (вход по e-mail и паролю): полный доступ
create policy "Владелец читает всё" on reviews
  for select to authenticated
  using (auth.jwt() ->> 'email' = 'owner@example.com');
create policy "Владелец изменяет" on reviews
  for update to authenticated
  using (auth.jwt() ->> 'email' = 'owner@example.com');
create policy "Владелец удаляет" on reviews
  for delete to authenticated
  using (auth.jwt() ->> 'email' = 'owner@example.com');

-- Пять тестовых записей
insert into reviews (name, email, city, project, rating, comment, created_at) values
  ('Айгерим', 'aigerim.test@example.com', 'Кызылорда', 'Прототип «Сытно»', 5, 'Очень понятный путь заказа: от выбора блюда до отслеживания курьера всё в пару нажатий.', '2026-11-24 10:15+00'),
  ('Данияр', 'daniyar.test@example.com', '', '3D-модели в Blender', 4, 'Робот получился аккуратным, особенно светящиеся глаза. Хотелось бы ещё вид сбоку.', '2026-11-25 14:40+00'),
  ('Мария', 'maria.test@example.com', 'Алматы', 'Сайт-портфолио', 5, 'Удобная навигация по разделам и тёмная тема — читать вечером приятно.', '2026-11-27 18:05+00'),
  ('Ерлан', 'erlan.test@example.com', '', 'Учебные работы по ПК', 4, 'Таблицы по операционным системам и файловым системам помогли подготовиться к зачёту.', '2026-11-29 09:30+00'),
  ('Алина', 'alina.test@example.com', 'Шымкент', 'Прототип «Добрые лапы»', 5, 'Карточки питомцев тёплые и понятные, форма заявки короткая — всё по делу.', '2026-12-01 12:20+00');
