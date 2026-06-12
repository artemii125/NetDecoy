# NetDecoy

Веб-приложение для обнаружения сканирования сети через систему сетевых приманок.
Серверная часть запускает многопоточный TCP-слушатель: для каждой включенной
приманки создается отдельный worker, который ожидает подключения на заданном
порту, отправляет имитационный баннер сервиса и фиксирует IP-адрес источника.

## Стек

- Backend: Node.js, Express, PostgreSQL, JWT, bcrypt, helmet, rate limiting.
- Listener: `worker_threads` + TCP-сокеты из модуля `net`.
- Frontend: React, Vite, React Router, Fetch API.
- База данных: PostgreSQL.

## Быстрый запуск

1. Установить зависимости:

```bash
npm install
```

2. Создать базу данных PostgreSQL:

```sql
CREATE USER netdecoy WITH PASSWORD 'netdecoy_password';
CREATE DATABASE netdecoy OWNER netdecoy;
```

То же самое лежит в файле `scripts/setup-db.sql`. Если `psql` доступен в PATH,
можно выполнить:

```powershell
psql -h 127.0.0.1 -U postgres -f scripts/setup-db.sql
```

3. Скопировать примеры переменных окружения:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

4. Запустить API и SPA:

```bash
npm run dev
```

После запуска:

- SPA: http://localhost:5173
- API health: http://localhost:5000/api/health

Если PowerShell блокирует команду `npm`, запускайте команды через `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

## Демо-пользователи

- `admin / admin123` — администратор.
- `analyst / secure123` — аналитик ИБ.
- `operator / operator123` — оператор просмотра.

## Что реализовано

- Авторизация и регистрация пользователей.
- Роли: администратор, аналитик ИБ, оператор.
- CRUD приманок и правил обнаружения.
- Журнал попыток соединения с фильтрацией и пагинацией.
- Алерты сканирования с изменением статуса.
- Журнал аудита действий пользователей и системных событий.
- Валидация входных данных на клиенте и сервере.
- Хеширование паролей через bcrypt.
- JWT-аутентификация.
- Многопоточный TCP-слушатель для имитации сервисов.

## Порты приманок по умолчанию

- SSH: `2222`
- FTP: `2121`
- Telnet: `2323`
- HTTP: `8080`
- RDP: `3389`

Если порт занят, приманка не ломает весь сервер: ошибка сохраняется в поле
`last_error`, остальные слушатели продолжают работать.

## Проверка

```bash
npm test
npm run build
```

## Загрузка на GitHub

```bash
git init
git add .
git commit -m "Initial NetDecoy project"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

Если репозиторий уже подключен, достаточно:

```bash
git add .
git commit -m "Transform project to NetDecoy honeypot"
git push
```
