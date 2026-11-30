# Delivery Contract

## CI workflow

- **Triggers**: `push` і `pull_request` до `main`; застарілий branch trigger прибрано.
- **Steps**: `npm ci` → `npm test` → `npx astro check` → `npm run build`.
- **Result**: усі кроки мають завершитися успішно; інакше PR не мержиться.

## Deploy workflow

- **Triggers**: `workflow_run` успішного CI на `main`, `workflow_dispatch`. Деплой не стартує, поки CI не зелений.
- **Required secrets**: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; перед міграціями перевіряється наявність `SESSION_SECRET` на Worker.
- **Steps**: `npm ci` → `npm run build` → перевірка секрета → `wrangler d1 migrations apply tusivka --remote` → `wrangler deploy --name tusivka`.
- **Concurrency**: `deploy-production`, `cancel-in-progress: false`.

## CodeQL workflow

- **Triggers**: `push` to `main`, `pull_request` to `main`, weekly Monday 04:27 UTC.
- **Permissions**: `contents: read`, `security-events: write`.
- **Languages**: `javascript-typescript`, `build-mode: none`.
- **Result**: analyses and alerts appear in GitHub Code scanning.

## Dependabot

- **Ecosystems**: `npm`, `github-actions`.
- **Schedule**: weekly, Monday 06:00 Europe/Kyiv.
- **Target branch**: `main`.
- **Grouping**: npm minor/patch в один PR.

## Public endpoint

- `https://tusivka.byndevav.workers.dev`
- Якщо hostname змінюється, новий TLS-сертифікат має бути перевірений перед оголошенням релізу.
