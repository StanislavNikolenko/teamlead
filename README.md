# Jira Project Assistant

Forge-приложение для Jira: показывает проблемные задачи проекта и помогает исправлять их автоматически.

## Стек

- **TypeScript** — backend и frontend
- **React** (функциональные компоненты) + **Material UI**
- **Zustand** — state management
- **Atlassian Forge** — платформа развёртывания
- **Jira REST API v3** — работа с задачами
- **Docker** — сборка и окружение разработки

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

### 1. Локально (без Docker)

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
forge install     # установка в Jira Cloud site

# Локальная разработка с hot reload
forge tunnel
```

### 2. Через Docker

```bash
docker compose up --build

# Войти в контейнер
docker exec -it jira-project-assistant sh

# Внутри контейнера
forge login
forge register
forge deploy
forge install
forge tunnel
```

### 3. После `forge register`

Обновите `app.id` в `manifest.yml` — CLI подставит реальный ID автоматически.

## Использование в Jira

1. Откройте любой проект в Jira Cloud
2. В боковом меню проекта найдите **Project Assistant**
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

Для полноценной разработки используйте `forge tunnel` — он проксирует Custom UI в Jira iframe.

## Скрипты

| Команда | Описание |
|---------|----------|
| `npm run install:all` | Установить все зависимости |
| `npm run build` | Собрать frontend + backend |
| `npm run build:frontend` | Только React UI |
| `npm run build:backend` | Только TypeScript backend |
| `npm run lint` | Проверка типов |
