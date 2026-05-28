# Безопасность внутренних и внешних массовых мероприятий

Проект для лабораторной работы №4: REST API, реляционная база данных, JWT-аутентификация, SPA-интерфейс, CRUD, обработка ошибок и базовая CI-проверка.

## Стек

- Backend: Node.js, Express, JWT, bcryptjs, helmet, express-rate-limit, zod.
- Database: PostgreSQL, схема создается автоматически при первом запуске backend.
- Frontend: React, Vite, React Router, Fetch API, lucide-react.
- CI/CD: GitHub Actions запускает установку зависимостей, тесты и сборку клиента.

## Быстрый запуск

```bash
npm install
npm run dev
```

После запуска:

- SPA: http://localhost:5173
- API: http://localhost:5000/api/health

Тестовый администратор:

- Логин: `admin`
- Пароль: `admin123`

## Сущности

- `users` - пользователи с ролями и хешированными паролями.
- `events` - внутренние и внешние массовые мероприятия.
- `security_zones` - зоны контроля: входы, сцена, периметр, медпункт, парковка.
- `incidents` - события безопасности, привязанные к мероприятию и зоне.
- `personnel` - сотрудники охраны, координаторы, медики, волонтеры.
- `audit_logs` - журнал действий пользователей.

## База данных

В проекте используется настоящая реляционная СУБД PostgreSQL. Mock API не используется.

Backend при запуске подключается к PostgreSQL, создает таблицы, индексы, внешние ключи и добавляет начальные данные, если таблица пользователей пуста. Параметры подключения задаются в `server/.env`:

```bash
PGHOST=localhost
PGPORT=5432
PGDATABASE=eventsecure
PGUSER=eventsecure
PGPASSWORD=eventsecure_password
```

## Основные эндпоинты

- `POST /api/auth/register` - регистрация.
- `POST /api/auth/login` - вход и получение JWT.
- `GET /api/auth/me` - текущий пользователь.
- `GET/POST/PUT/DELETE /api/events` - CRUD мероприятий.
- `GET/POST/PUT/DELETE /api/zones` - CRUD зон безопасности.
- `GET/POST/PUT/DELETE /api/incidents` - CRUD инцидентов.
- `GET/POST/PUT/DELETE /api/personnel` - CRUD персонала.
- `GET /api/dashboard` - сводка для главной панели.
- `GET /api/audit` - журнал аудита.

## Безопасность

Пароли хранятся только в виде bcrypt-хешей. Доступ к защищенным ресурсам требует заголовок `Authorization: Bearer <token>`. Для API включены security-заголовки `helmet`, ограничение частоты запросов, CORS для фронтенда, централизованная обработка ошибок и валидация входных JSON-данных через `zod`.

В SPA токен хранится в `localStorage`, что удобно для лабораторного стенда, но в промышленном варианте предпочтительнее httpOnly SameSite cookie с CSRF-защитой. На клиенте реализован перехват `401 Unauthorized`: токен удаляется, пользователь возвращается на страницу входа.

## Валидация ввода

Проверка данных реализована на двух уровнях:

- На клиенте: формы входа, регистрации, мероприятий, инцидентов, зон и персонала проверяют обязательные поля, длину текста, числовые диапазоны, email, телефон и порядок дат до отправки запроса.
- На сервере: все входящие JSON-запросы повторно проверяются через `zod`, поэтому некорректные данные не попадают в базу даже при прямом запросе к API.

Ошибки отображаются под конкретными полями, а серверные ответы `400 Bad Request` раскладываются обратно по полям формы.

## Хост practice2

Для сервера `practice2` из НГТУ сейчас видны такие пробросы:

- Виртуальный сервер: `practice2`
- Внутренний адрес: `172.17.29.20`
- SSH: `ssh.cloud.nstu.ru:5310`
- Frontend: внутренний `172.17.29.20:80` → внешний `http://217.71.129.139:5350`
- Backend API: внутренний `172.17.29.20:1337` → внешний `http://217.71.129.139:5698/api`
- PostgreSQL: локальная база на сервере `practice2`, база `eventsecure`

Готовые примеры конфигурации лежат в `server/.env.practice2.example` и `client/.env.practice2.example`.

На сервере `practice2` можно создать `.env` файлы так:

`server/.env`

```bash
SERVER_PORT=1337
SERVER_HOST=0.0.0.0
CLIENT_ORIGIN=http://217.71.129.139:5350,http://localhost:5173
JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=7d
PGHOST=localhost
PGPORT=5432
PGDATABASE=eventsecure
PGUSER=eventsecure
PGPASSWORD=eventsecure_password
```

`client/.env`

```bash
VITE_API_URL=http://217.71.129.139:5698/api
VITE_DEV_HOST=0.0.0.0
VITE_DEV_PORT=5173
VITE_PREVIEW_HOST=0.0.0.0
VITE_PREVIEW_PORT=4173
```

После этого production-запуск:

```bash
npm install
npm run build
npm run practice2:start
```

Открывать в браузере: `http://217.71.129.139:5350`.

Фронтенд отдается через Apache на порту `80`, потому что порт `1194` на сервере уже занят OpenVPN. Backend работает как systemd-служба `eventsecure-api.service`.

Для удобства есть готовый запуск в фоне:

```bash
npm run practice2:start
```

Остановка:

```bash
npm run practice2:stop
```

Логи после запуска:

```bash
journalctl -u eventsecure-api.service -f
tail -f /var/log/apache2/error.log
```

## Скрипты

```bash
npm run dev      # API и SPA одновременно
npm run build    # сборка фронтенда
npm test         # тесты workspace-пакетов
```
