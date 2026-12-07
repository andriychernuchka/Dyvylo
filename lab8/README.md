# DYVYLO — Лабораторна робота №8

**Тема:** компонентне (юніт) тестування React-додатка за допомогою Cypress та вимірювання покриття коду (code coverage).

## Мета роботи

Написати юніт/компонентні тести до всіх компонентів, сторінок, хуків та API-модулів застосунку `DYVYLO`, запустити їх у Cypress і отримати звіт про покриття коду з перевіркою мінімальних порогів.

## Технології

| Призначення | Інструмент |
| --- | --- |
| UI | React 19, React Router 7, Vite 8 |
| Тест-раннер | Cypress 16 (Component Testing) |
| Монтування компонентів | `@cypress/react` 10 |
| Збір покриття | `vite-plugin-istanbul`, `@cypress/code-coverage` |
| Звіт покриття | `nyc` (istanbul) |
| Сервер | Node.js + Express, MySQL 8 (`mysql2/promise`) |

## Структура проєкту

```
lab8/
├── package.json              # npm workspaces: server + client
├── scripts/dev.js            # одночасний запуск сервера та клієнта
├── server/                   # Express API
└── client/
    ├── cypress.config.js     # конфігурація Cypress Component Testing
    ├── vite.config.js        # Vite + інструментація istanbul
    ├── .nycrc                # межі покриття та пороги
    ├── scripts/
    │   └── fix-coverage-maps.cjs
    ├── cypress/support/
    │   ├── component.js      # підключення @cypress/react та code-coverage
    │   ├── commands.js
    │   ├── component-index.html
    │   └── testUtils.jsx     # хелпери: stubApi, mountWithRouter, seedAuth…
    └── src/
        ├── api/              # 7 модулів + тести
        ├── components/ui/    # Badge, Button, Card, Input, Modal + тести
        ├── features/         # catalog, player + тести
        ├── hooks/            # 7 хуків + тести
        ├── layouts/          # Header, Footer, MainLayout + тести
        ├── pages/            # 6 сторінок + тести
        ├── routes/           # AppRoutes, ProtectedRoute + тести
        └── App.cy.jsx
```

Тести лежать поруч із вихідним кодом і мають суфікс `*.cy.js` / `*.cy.jsx`.

## Встановлення та запуск

```bash
# з кореня lab8
brew services start mysql          # або інший спосіб запуску MySQL 8
cp server/.env.example server/.env # за потреби відредагуйте доступ до MySQL (MYSQL_*)
npm install

# запуск застосунку (сервер + клієнт)
npm run dev

# відкрити Cypress у браузері
npm run cypress:open --workspace client

# запустити всі компонентні тести headless
npm test

# згенерувати звіт покриття (HTML + text + lcov)
npm run coverage

# запустити тести та перевірити пороги покриття
npm run coverage:check
```

Звіт у форматі HTML з'являється у `client/coverage/index.html`, машинний звіт — `client/coverage/lcov.info`.

## База даних

Сервер використовує MySQL 8 через пул з'єднань `mysql2/promise`. Параметри підключення
зчитуються зі `server/.env` (`MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`,
`MYSQL_DATABASE`, `MYSQL_CONNECTION_LIMIT`). Під час старту застосунок створює базу
`dyvylo_lab8`, якщо її ще немає, виконує `CREATE TABLE IF NOT EXISTS` для восьми таблиць
і ідемпотентно наповнює каталог та демо-користувача `operator@dyvylo.net` / `demo`.

## Що тестується

### UI-компоненти

- `Badge` — рендер тексту, варіанти, кастомні класи.
- `Button` — варіанти, розміри, `disabled`, обробник кліку.
- `Card` — модифікатори `hoverable` / `clickable`, `onClick`.
- `Input` — підпис, помилка, `id`, передавання атрибутів.
- `Modal` — відкриття/закриття, Escape, клік по фону, блокування скролу.

### Компоненти фіч

- `EpisodeCard` — номер, назва, тривалість, прогрес, посилання на плеєр.
- `FilterPanel` — пошук, категорії, сортування.
- `HeroSpotlight` — заголовок, опис, кнопки, стан закладки.
- `MediaCard` — постер, рейтинг, тип, перехід на сторінку тайтла.
- `PlayerViewport` — відтворення, прогрес, збереження позиції, `pagehide`/`keepalive`.
- `TelemetryCard` — метрики якості та бітрейту.

### Layout та сторінки

- `Header` — навігація, гість/авторизований користувач, вихід.
- `Footer`, `MainLayout` — структура сторінки.
- `HomePage` — hero, добірки, «Продовжити перегляд», закладки.
- `CatalogPage` — фільтри, пошук, сортування, синхронізація з URL.
- `TitlePage` — тайтл, епізоди, плеєр, дзеркала, закладки, прогрес.
- `AuthPage` — вхід, реєстрація, відновлення пароля.
- `ProfilePage` — профіль, статистика, закладки, зміна пароля.
- `NotFoundPage` — 404 та посилання назад.

### Хуки та API

- Хуки: `useAuth`, `useBookmarks`, `useContinueWatching`, `useMirrors`, `useProfile`, `useTitle`, `useTitles`.
- API-модулі: `client`, `auth`, `bookmarks`, `mirrors`, `player`, `profile`, `titles` — перевіряються запити, заголовки, серіалізація, обробка помилок і 401.

### Роутинг

- `AppRoutes` — усі маршрути, 404, захищений `/profile`.
- `ProtectedRoute` — редирект гостя на `/auth` зі збереженням початкового шляху.
- `App` — кореневий каркас застосунку.

## Підхід до тестування

- Компоненти монтуються через `cy.mount()`.
- Мережа ізолюється: `cy.stubApi()` підміняє `window.fetch` і повертає заздалегідь задані `Response`; кожен запит отримує свіжий `clone()`, тому один фікстур можна використовувати повторно.
- Для перевірки навігації використовується `mountWithRouter()` та `LocationProbe`.
- Авторизація імітується через `seedAuth()`, який записує токен і користувача в `localStorage`.
- Асинхронні стани перевіряються як `loading`, `error` та `empty`.
- Для таймерів плеєра використовуються реальні очікування (`cy.wait`), оскільки `cy.clock()` у компонентному режимі не керує таймерами вікна застосунку.

## Покриття коду

Інструментація вмикається у `vite.config.js` через `vite-plugin-istanbul`. Під час тестів `@cypress/code-coverage` збирає `window.__coverage__` і складає результат у `.nyc_output/out.json`. Далі `nyc` формує звіт.

Охоплюється весь `src/`, крім:

- `src/main.jsx` (точка входу, лише рендер кореня);
- самих тестів `*.cy.js` / `*.cy.jsx`.

### Пороги (`client/.nycrc`)

| Метрика | Мінімум |
| --- | --- |
| Statements | 80% |
| Lines | 80% |
| Functions | 80% |
| Branches | 70% |

`npm run coverage:check` завершується з помилкою, якщо хоча б один поріг не виконано.

### Результат останнього прогону

```
All files        |   97.39 |    91.02 |   95.6 |   98.16 |
```

- **246 тестів**, усі проходять.
- Покриття: statements — 97.39%, branches — 91.02%, functions — 95.6%, lines — 98.16%.

### Виправлення source map

Vite інструментує вже перетворений React/JSX-код, тому карти джерел іноді не містять відображення для кожного рядка. Через це `nyc` відкидав твердження у дуже маленьких файлах (`App.jsx`, `Footer.jsx`, `MainLayout.jsx`, `AppRoutes.jsx`, `TelemetryCard.jsx`) і показував для них 0%. Скрипт `client/scripts/fix-coverage-maps.cjs` доповнює карту джерел відображеннями для кожного рядка перед формуванням звіту. Це не впливає на самі тести чи на вихідний код застосунку.

## Внесені зміни у вихідний код

Лише атрибути для тестів, без зміни логіки:

- `data-testid="player-scrubber"` та `data-testid="player-progress"` у `PlayerViewport.jsx`;
- `data-testid="episode-progress"` у `EpisodeCard.jsx`.

Решта компонентів тестується через наявні ролі, підписи та тексти.
