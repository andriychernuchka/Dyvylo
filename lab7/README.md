# DYVYLO — Lab 7 (API)

Node.js / Express 5 API для стрімінг-агрегатора DYVYLO. Дані зберігаються у MySQL
(драйвер `mysql2/promise`, пул з'єднань, явні транзакції для багатокрокових операцій).

## Вимоги

- Node.js 20.6+ (скрипти використовують `--env-file-if-exists`)
- MySQL 8.0+ (InnoDB, `utf8mb4`)

## Запуск

```bash
brew services start mysql

cd lab7
npm install
cp server/.env.example server/.env   # за потреби відредагуйте доступ до MySQL
npm run dev:server
```

Сервер слухає `http://localhost:4000/api`. Під час старту застосунок:

1. створює базу `dyvylo_lab7`, якщо її ще немає;
2. створює таблиці (`CREATE TABLE IF NOT EXISTS`);
3. ідемпотентно наповнює каталог і демо-користувача.

Демо-акаунт: `operator@dyvylo.net` / `demo`.

## Конфігурація

Змінні оточення читаються зі `server/.env` (файл у `.gitignore`):

| Змінна | За замовчуванням |
| --- | --- |
| `PORT` | `4000` |
| `JWT_SECRET` | `dyvylo-lab7-development-secret` |
| `JWT_EXPIRES_IN` | `7d` |
| `CORS_ORIGIN` | `http://localhost:5173` |
| `MYSQL_HOST` | `127.0.0.1` |
| `MYSQL_PORT` | `3306` |
| `MYSQL_USER` | `root` |
| `MYSQL_PASSWORD` | порожній |
| `MYSQL_DATABASE` | `dyvylo_lab7` |
| `MYSQL_CONNECTION_LIMIT` | `10` |

## Структура

```
server/src/
  config.js          конфігурація застосунку та MySQL
  db/index.js        пул mysql2, queryOne, withTransaction, initDatabase
  db/schema.js       DDL для восьми таблиць
  db/seed.js         ідемпотентний сід каталогу та демо-користувача
  services/          бізнес-логіка (async/await)
  controllers/       HTTP-обробники, усі обгорнуті в asyncHandler
  routes/            маршрути /api
```

## API

| Метод | Шлях | Опис |
| --- | --- | --- |
| `GET` | `/api/health` | перевірка стану |
| `POST` | `/api/auth/register` | реєстрація |
| `POST` | `/api/auth/login` | вхід |
| `POST` | `/api/auth/forgot-password` | токен відновлення |
| `POST` | `/api/auth/reset-password` | зміна пароля за токеном |
| `GET` | `/api/auth/me` | поточний користувач |
| `GET` | `/api/titles` | каталог з фільтрами та пагінацією |
| `GET` | `/api/titles/:id` | тайтл з епізодами |
| `GET` | `/api/titles/:id/episodes` | епізоди з прогрессом |
| `GET` | `/api/bookmarks` | закладки |
| `POST` | `/api/bookmarks` | додати закладку |
| `DELETE` | `/api/bookmarks/:titleId` | прибрати закладку |
| `GET` | `/api/player/progress` | історія перегляду |
| `PUT` | `/api/player/progress` | зберегти прогрес |
| `GET` | `/api/mirrors` | список дзеркал |
| `GET` | `/api/mirrors/:titleId/selection` | вибране дзеркало |
| `GET` | `/api/profile` | профіль зі статистикою |
