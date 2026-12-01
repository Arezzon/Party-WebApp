# «Тусовка» — сервіс подій

Спрощений Meetup: користувачі створюють події з обмеженою кількістю місць, інші на них записуються. Публічні/приватні події, обкладинки, пошук, коментарі, запрошення, профіль.

Стек: **Astro 7 (SSR на Cloudflare Workers через `@astrojs/cloudflare`) + React 19 + Tailwind 4 + shadcn/ui + React Bits** (registry `@reactbits`). Дані — D1 (SQLite сумісний), обкладинки — BLOB у D1.

## Архітектура

![SVG-версія архітектури](docs/architecture.svg)

Нижче ASCII-версія для терміналу (згенеровано `beautiful-mermaid` у режимі `useAscii: true`):

```text
  +----------------------------------------+     +-----------------------------------------+        +------------------------+     +---------------------------+
  |                                        |     |                                         |        |                        |     |                           |
  |                                        |     |                                         |        |                        |     |                           |
  |                Браузер                 |  +--|               migrations/               |        |     GitHub Actions     |     |     tests/ · node:test    |
  |        HTML · Astro · React 19         |  |  |                0001–0003                |        |  CI · CodeQL · Deploy  |     | 48 тестів · SQLite у Node |
  |                                        |  |  |                                         |        |                        |     |                           |
  +----------------------------------------+  |  +-----------------------------------------+        +------------------------+     +---------------------------+
                       |                      |                                                                  :                               :              
                       |                      |                                                                  :                               :              
                     HTTPS                    |                                                                  :                               :              
                       |                      |                                                                  :                               :              
                       |                      |                                                                  :                               :              
+----------------------|----------------------|----------------------------------------------+                   :                               :              
|                      |      Cloudflare Workers · Astro 7 SSR                               |                   :                               :              
|                      |                      |                                              |                   :                               :              
|                      v                      |                                              |                   :                               :              
| +----------------------------------------+  |  +-----------------------------------------+ |                   :                               :              
| |                                        |  |  |                                         | |                   :                               :              
| |                                        |  |  |                                         | |                   :                               :              
| |             middleware.ts              |  |  |                    CF                   |<......деплой........+                               :              
| |   Origin · сесія · rate-limit · CSP    |  |  |                                         | |                                                   :              
| |                                        |  |  |                                         | |                                                   :              
| +----------------------------------------+  |  +-----------------------------------------+ |                                                   :              
|                      |                      |                                              |                                                   :              
|                      |                      |                                              |                                                   :              
|                      +----------------------|-----------------------+                      |                                                   :              
|                      |                      |                       |                      |                                                   :              
|                      v                      |                       v                      |                                                   :              
| +----------------------------------------+  |  +-----------------------------------------+ |                                                   :              
| |                                        |  |  |                                         | |                                                   :              
| |                                        |  |  |                                         | |                                                   :              
| |               src/pages                |--+  |              src/pages/api              | |                                                   :              
| |    SSR-сторінки · приватні інвайти     |  |  |    REST · RSVP · коментарі · профіль    | |                                                   :              
| |                                        |  |  |                                         | |                                                   :              
| +----------------------------------------+  |  +-----------------------------------------+ |                                                   :              
|                      |                      |                       |                      |                                                   :              
|                      |                      |                       |                      |                                                   :              
|                      +----------------------+-----------------------+------------------------------------------+                               :              
|                      |                      |                       |                      |                   |                               :              
|                      v                      |                       v                      |                   v                               :              
| +----------------------------------------+  |  +-----------------------------------------+ |      +------------------------+                   :              
| |                                        |  |  |                                         | |      |                        |                   :              
| |                                        |  |  |                                         | |      |                        |                   :              
| |             src/components             |  |  |                 src/lib                 | |      |     Worker Assets      |                   :              
| | Astro UI · React-острівці · React Bits |  |  | auth · events · moderation · validation | |      | dist/ · статичні файли |                   :              
| |                                        |  |  |                                         | |      |                        |                   :              
| +----------------------------------------+  |  +-----------------------------------------+ |      +------------------------+                   :              
|                                             |                       |                      |                                                   :              
|                                             |                       |                      |                                                   :              
|                                             |                       |                      |                                                   :              
|                                             |                       |                      |                                                   :              
|                                             |                       |                      |                                                   :              
| +----------------------------------------+  |                       |                      |                                                   :              
| |                                        |  |                       |                      |                                                   :              
| |                                        |  |                       |                      |                                                   :              
| |                 db.ts                  |<.........................+..........................................................................+              
| |             async D1-фасад             |  |                                              |                                                                  
| |                                        |  |                                              |                                                                  
| +----------------------------------------+  |                                              |                                                                  
|                      |                      |                                              |                                                                  
+----------------------|----------------------|----------------------------------------------+                                                                  
                       +----------------------+                                                                                                                 
                       |                                                                                                                                        
                       |                                                                                                                                        
                       v                                                                                                                                        
  .----------------------------------------.                                                                                                                    
  |                                        |                                                                                                                    
  |             Cloudflare D1              |                                                                                                                    
  |         Users · Events · RSVP          |                                                                                                                    
  |     Comments · Reports · Sessions      |                                                                                                                    
  |                                        |                                                                                                                    
  |                                        |                                                                                                                    
  '----------------------------------------'                                                                                                                    
```

Діаграма згенерована з [`docs/architecture.mmd`](docs/architecture.mmd) бібліотекою [`beautiful-mermaid`](https://github.com/lukilabs/beautiful-mermaid); щоб оновити після змін структури, запусти `npm run docs:architecture` (SVG) або `npm run docs:ascii` (ASCII).

## Запуск

Потрібен **Node ≥ 22.23.4** (Astro 7). Якщо системний Node старіший — додай до PATH новіший, напр. `export PATH=/data/home/.hermes/tools/node-26.12.1-linux-x64/bin:$PATH`.

```bash
npm install
cp .env.example .env
printf 'SESSION_SECRET=%s\n' "$(openssl rand -hex 32)" > .dev.vars
npm run dev          # http://localhost:4321, локальний workerd + локальна D1
```

Продакшен (Cloudflare Workers Free):

```bash
npm ci
npm run build
npx wrangler d1 migrations apply tusivka --local
npx wrangler d1 migrations apply tusivka --remote
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```

Працює на https://tusivka.byndevav.workers.dev. D1 Free: 5 млн read/день,
100 тис. write/день, 5 ГБ. D1 обмежує рядок/BLOB 2 МБ, тому обкладинки — до
1.5 МБ і зберігаються оригінальними байтами (без `sharp`/R2).

### Швидкість

Незалежні D1-читання на сторінці події йдуть паралельно; схема бази зафіксована
в коді й не інтроспегується через `PRAGMA` на кожен запит. Обкладинки читаються
окремим мінімальним запитом, мають ETag і кешуються на edge тільки для публічних
подій (приватні — `private, no-store`).

```bash
BASE=https://tusivka.byndevav.workers.dev bash scripts/perf-check.sh
```

Пороги: головна < 400 мс, подія < 800 мс, обкладинка < 500 мс. Скрипт додає
cache-buster, бо інакше Cloudflare віддає стару закешовану відповідь і ховає
реальну зміну часу.

## Змінні середовища

| Змінна | За замовчуванням | Призначення |
|---|---|---|
| `DATABASE_PATH` | `./data/tusivka.db` | Шлях до SQLite (папка створиться автоматично) |
| `SESSION_SECRET` | dev-заглушка | Секрет сесій; **змінити в проді** |
| `SESSION_COOKIE_NAME` | `session` | Ім'я cookie |
| `SESSION_TTL_DAYS` | `30` | Термін життя сесії |
| `SECURE_COOKIES` | `false` | `true` тільки на HTTPS |
| `MAX_UPLOAD_BYTES` | `1500000` | Ліміт multipart у коді; прод у `wrangler.jsonc` перевизначає на `1572864` (1.5 МБ) |
| `MAX_LOGIN_ATTEMPTS` / `LOGIN_WINDOW_MS` | `10` / `60000` | Rate-limit логіну |
| `MAX_EVENT_YEARS` | `2` | Максимальний горизонт дати події |
| `MODERATOR_EMAILS` | `arsen@tusivka.local` | Email-и модераторів через кому; регістр не враховується |

Усі змінні мають безпечні дефолти — без `.env` застосунок піднімається в dev-режимі.

## Команди

```bash
npm test                    # 48 автотестів (node:test)
npx astro check             # перевірка типів; має бути 0 errors
npm run build               # продакшен-білд
npm run docs:architecture   # перегенерувати архітектурну діаграму
bash scripts/perf-check.sh  # заміри часу відповіді продових маршрутів
```

## CI/CD

- `.github/workflows/ci.yml` — на push у `main` і на PR до `main`: `npm ci`, 48 тестів, `astro check`, білд.
- `.github/workflows/deploy.yml` — деплой тільки після успішного CI на `main` (або вручну): білд, `wrangler d1 migrations apply tusivka --remote`, `wrangler deploy`.
- `.github/workflows/codeql.yml` — щотижневий і PR-аналіз JS/TS на SQL-ін'єкції, XSS та інші патерни.
- `.github/dependabot.yml` — щотижневі PR на оновлення npm-залежностей і GitHub Actions (група minor/patch разом).

Обов'язкові секрети репозиторію (Settings → Secrets and variables → Actions):

- `CLOUDFLARE_API_TOKEN` — токен із `Workers Scripts: Edit`, `D1: Edit`, `Account Settings: Read`.
- `CLOUDFLARE_ACCOUNT_ID` — ID акаунта Cloudflare.

`SESSION_SECRET` зберігається безпосередньо у Worker через `wrangler secret put` і в Actions не дублюється.

## Структура

- `specs/001-tusivka-events/`, `specs/002-moderation-reports/`, `specs/003-cloudflare-workers-cicd/` — Spec Kit: `spec.md`, `plan.md`, `tasks.md`, `data-model.md`, `contracts/`, `checklists/`
- `.specify/memory/constitution.md` — принципи проєкту
- `src/lib/` — async D1-фасад, auth, валідація, ідемпотентність, moderation, зображення, час, події
- `migrations/0001_init.sql` — схема D1; `wrangler.jsonc` — binding `DB` і змінні
- `src/pages/api/` — REST-екшени (події, RSVP, коментарі, профіль, скарги)
- `src/pages/events/`, `src/pages/invite/` — сторінки подій і запрошень
- `src/components/` — React-острівці (форми) і Astro-компоненти
- `tests/` — автотести безпеки, concurrency, валідації, приватності, акаунта, модерації; `self-audit.mjs` — живий HTTP-аудит проти `BASE_URL` без зміни даних

## Безпека й дані

- Паролі: scrypt `salt:hash`; сесії в БД, HttpOnly/SameSite=Lax cookie; вихід інвалідує сесію.
- CSRF: перевірка `Origin` на мутаціях; security-headers включно з `nosniff` і CSP.
- Обкладинки: магічні байти, ≤1.5 МБ, оригінальні байти без перекодування, збереження в БД, filename ігнорується.
- Приватні події: 404 на сторінку/обкладинку/RSVP/коментар без інвайту; 32-байтовий токен.
- ідемпотентність мутацій; гонка за останнє місце вирішується транзакцією.
- Персональні дані: `/privacy`, `/rules`, редагування імені та видалення акаунта з каскадом і знеособленням коментарів.
- Скарги: один відкритий запис на `(коментар, скаржник)`; модератор має `/moderation`, закриває скаргу або видаляє коментар, рішення пишеться в `ModerationActions`. Видалення коментаря автором події з прапорцем скарги теж фіксується.

## Модерація

Скарга з форми на сторінці події йде на `POST /api/comments/:id/report` (JSON `{ reason }` або форма); повторна скарга перетворюється на той самий відкритий запис. Для модераторів (`MODERATOR_EMAILS`):

- `GET /moderation` — черга відкритих скарг (HTML);
- `GET /api/moderation/reports` — та сама черга JSON;
- `POST /api/moderation/:id/dismiss` — відхилити скаргу;
- `POST /api/moderation/:id/delete` — видалити коментар.

Усі модераторські мутації перевіряють роль і `Origin`. Наявна, але не відкрита або неіснуюча скарга → 404.
Повна специфікація — `specs/002-moderation-reports/`.

## Додатково

Дизайн-токени — Linear-style dark (локальний шрифт Geist, без зовнішніх CDN). Анімації — компоненти React Bits через MCP-registry.
