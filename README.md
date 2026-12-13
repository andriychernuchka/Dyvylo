# DYVYLO

Вебзастосунок для каталогу фільмів і серіалів: React + Vite на клієнті, Express API та MySQL на сервері.

## Структура

```text
.
├── client/                 # React, Vite, Cypress
├── server/                 # Express API, MySQL, схема й seed-дані
├── scripts/                # спільні сценарії розробки та E2E
├── design/                 # макети інтерфейсу
├── package.json            # npm workspaces та спільні команди
├── package-lock.json       # зафіксовані залежності
└── render.yaml             # конфігурація деплою на Render
```

## Локальний запуск

Потрібні Node.js `22.12+` і MySQL 8.

```bash
npm ci
cp server/.env.example server/.env
```

Заповніть параметри MySQL у `server/.env`, після чого запустіть застосунок:

```bash
npm run dev
```

Клієнт доступний на `http://localhost:5173`, API — на `http://localhost:4000/api`. Vite проксуює запити `/api` до локального сервера.

Окремі команди:

```bash
npm run dev:client
npm run dev:server
npm run build
npm start
```

## Перевірки

```bash
npm run test:component
npm run test:e2e
npm run coverage:check
```

E2E-тести використовують справжній API та MySQL — перед запуском налаштуйте `server/.env`.

## Деплой на Render

`render.yaml` створює один Node Web Service: під час збірки компілюється Vite-клієнт, а Express обслуговує API та готовий інтерфейс. Маршрут health check: `/api/health`; прямі переходи на сторінки React Router підтримуються.

Render не надає керовану MySQL-базу. Перед деплоєм підготуйте сумісний зовнішній MySQL 8 і створіть у ньому базу даних. У Render Blueprint або в налаштуваннях сервісу задайте:

- `MYSQL_HOST` — хост бази даних;
- `MYSQL_PORT` — порт (типово `3306`);
- `MYSQL_USER` і `MYSQL_PASSWORD` — облікові дані;
- `MYSQL_DATABASE` — назва вже створеної бази;
- `JWT_SECRET` — довгий випадковий секрет (Blueprint генерує його автоматично).

Не додавайте `.env` до Git. Локальний шаблон без секретів: `server/.env.example`. Після імпорту Blueprint перевірте, що база дозволяє підключення з Render; міграції/таблиці й демо-каталог застосунок створює під час старту.
