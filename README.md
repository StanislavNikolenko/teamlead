# Jira Project Assistant

Forge-приложение для Jira: показывает проблемные задачи проекта и помогает исправлять их автоматически.

## Стек

- **TypeScript** — backend и frontend
- **React** (функциональные компоненты) + **Material UI**
- **Zustand** — state management
- **Atlassian Forge** — платформа развёртывания
- **Jira REST API v3** — работа с задачами
- **Docker** — опциональная среда разработки (Linux, macOS, Windows)

## Функционал

### Вкладка Tasks
- Таблица задач: Key, Summary, Status, Assignee, Priority, Actions
- Подсветка проблем:
  - 🔴 **Красный** — задача без исполнителя
  - 🟡 **Жёлтый** — низкий приоритет + дедлайн в течение 7 дней
- Кнопка **Fix** для проблемных задач

### Автоисправления
| Проблема | Действие |
|----------|----------|
| Нет исполнителя | Модалка выбора участника проекта |
| Низкий приоритет + дедлайн | Предложение повысить до Medium / High |

### Панель управления
- Статистика проекта (всего / без исполнителя / проблемные)
- Dropdown выбора проекта
- **Auto-assign unassigned** — массовое назначение с подтверждением

### Вкладка Team
- Список участников проекта
- Количество назначенных задач
- Индикатор активности (0–100%)

## Структура проекта

```
jira-project-assistant/
├── manifest.yml              # Forge manifest
├── src/
│   ├── index.ts              # Resolver handlers
│   ├── services/jira-api.ts  # Jira API v3 client
│   └── types/jira.ts         # Backend types
├── static/app/               # React Custom UI (Vite)
│   └── src/
│       ├── api/              # @forge/bridge invocations
│       ├── components/       # UI components
│       ├── store/            # Zustand store
│       └── types/            # Frontend types
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Быстрый старт

> **Важно:** приложение работает в **Jira Cloud** после `forge deploy` + `forge install`. Docker и Node нужны только **разработчику** для сборки и деплоя, не конечным пользователям.

### Деплой: что делает каждая команда

| Команда | Когда использовать |
|---------|-------------------|
| `npm run build` | Собрать frontend и backend перед деплоем |
| `forge deploy` | Загрузить код в облако Atlassian |
| `forge install` | **Первый раз** — установить приложение на Jira-сайт |
| `forge install --upgrade` | **После каждого deploy** — обновить уже установленное приложение |
| `forge tunnel` | Опционально: локальная разработка без частых deploy (см. ниже) |

Типичный цикл после изменений в коде:

```bash
npm run build
forge deploy
forge install --upgrade
```

### 1. Локально (без Docker)

Подходит для macOS и Windows. На Linux без keychain может понадобиться вход через переменные окружения (как в Docker-секции).

```bash
# Установка зависимостей
npm run install:all

# Сборка
npm run build

# Установка Forge CLI (если не установлен)
npm install -g @forge/cli

# Авторизация и регистрация приложения
forge login
forge register    # первый раз — создаст app id в manifest.yml
forge deploy
forge install     # первый раз — установка на Jira Cloud site
# forge install --upgrade   # при следующих деплоях

# Опционально: локальная разработка без deploy после каждой правки
forge tunnel
```

Токен для `forge login` — **Forge CLI scoped API token**: https://go.atlassian.com/forge-cli-api-token

### 2. Через Docker (Linux, macOS, Windows)

В контейнере нет keychain (macOS Keychain / Linux libsecret), поэтому **`forge login` внутри Docker не работает**. Используй переменные окружения — они уже прописаны в `docker-compose.yml`.

**Вариант A — файл `.env`** (удобно на Windows и Linux):

```env
FORGE_EMAIL=your@email.com
FORGE_API_TOKEN=your-forge-scoped-api-token
```

**Вариант B — export в терминале** (bash/zsh на macOS/Linux):

```bash
export FORGE_EMAIL=your@email.com
export FORGE_API_TOKEN=your-forge-scoped-api-token
```

**Windows PowerShell:**

```powershell
$env:FORGE_EMAIL="your@email.com"
$env:FORGE_API_TOKEN="your-forge-scoped-api-token"
```

Запуск:

```bash
# Запустить контейнер (оставь терминал открытым или добавь -d для фона)
docker compose up --build

# В другом терминале — войти в контейнер
docker exec -it jira-project-assistant sh

# Внутри контейнера — forge login НЕ нужен:
npm run build              # если менял код после старта контейнера
forge deploy
forge install              # первый раз
# forge install --upgrade  # при следующих деплоях
```

### 3. Первый запуск и `app.id`

- `forge register` нужен **один раз**, если создаёте своё Forge-приложение с нуля — CLI запишет `app.id` в `manifest.yml`.
- Если клонируете репозиторий с уже существующим `app.id`, нужны права на это приложение в Atlassian, либо свой `forge register`.

## Использование в Jira

1. Откройте любой проект в Jira Cloud
2. На **горизонтальной панели вкладок проекта** (рядом с Board и т.п.) откройте **Project Assistant**

   ![Вкладка Project Assistant в Jira](./docs/screenshots/jira-project-assistant-tab.png)

3. Выберите проект в dropdown (по умолчанию — текущий)
4. Просматривайте задачи, исправляйте проблемы кнопкой **Fix**
5. Используйте **Auto-assign unassigned** для массового назначения

## API Resolver endpoints

| Resolver | Описание |
|----------|----------|
| `getProjects` | Список проектов |
| `getIssues` | Задачи + статистика |
| `getMembers` | Участники + нагрузка |
| `assignIssue` | Назначить исполнителя |
| `updatePriority` | Изменить приоритет |
| `autoAssignUnassigned` | Массовое назначение |

Все ответы типизированы через `ApiResponse<T>` с полями `success`, `data` / `error`.

## Права (scopes)

- `read:jira-work` — чтение задач и проектов
- `write:jira-work` — обновление задач
- `read:jira-user` — чтение пользователей

## Особенности реализации

- **Оптимистичные обновления** — UI обновляется до ответа API, откатывается при ошибке
- **Loading/error states** — отдельные состояния для каждого действия
- **Подтверждающие диалоги** — для массового auto-assign
- **Типизация** — все API запросы и ответы типизированы в `src/types/jira.ts` и `static/app/src/types/jira.ts`

## Разработка frontend

```bash
cd static/app
npm run dev    # Vite dev server (без Forge bridge — только UI)
```

Для полноценной разработки используйте `forge tunnel` на **хосте** — он проксирует Custom UI в Jira iframe. Tunnel не заменяет deploy: для «боевой» версии всё равно нужны `forge deploy` и `forge install --upgrade`.

## Скрипты

| Команда | Описание |
|---------|----------|
| `npm run install:all` | Установить все зависимости |
| `npm run build` | Собрать frontend + backend |
| `npm run build:frontend` | Только React UI |
| `npm run build:backend` | Только TypeScript backend |
| `npm run lint` | Проверка типов |
