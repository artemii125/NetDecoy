# Памятка по запуску проекта

Проект: "Безопасность внутренних и внешних массовых мероприятий".

## Доступы к приложению

- Логин: `admin`
- Пароль: `admin123`

Пароль, который был передан отдельно, используется для SSH-входа на сервер `practice2`, а не для входа в само веб-приложение.

## Где открыть развернутый проект

- Сайт: http://217.71.129.139:5350
- API: http://217.71.129.139:5698/api
- Проверка API: http://217.71.129.139:5698/api/health

## Как зайти на сервер practice2

```bash
ssh -p 5310 root@ssh.cloud.nstu.ru
```

После команды нужно ввести пароль SSH.

Проект на сервере лежит здесь:

```bash
cd /root/lab4
```

## Как перезапустить проект на сервере

На сервере выполнить:

```bash
cd /root/lab4
npm run practice2:start
```

Скрипт сам:

- устанавливает зависимости;
- поднимает PostgreSQL;
- создает базу `eventsecure`, если ее еще нет;
- собирает frontend;
- кладет frontend в Apache;
- перезапускает backend-сервис `eventsecure-api.service`.

## Как остановить backend на сервере

```bash
cd /root/lab4
npm run practice2:stop
```

Frontend при этом останется в Apache, но API будет остановлен.

## Как проверить состояние backend

```bash
systemctl status eventsecure-api.service
```

Логи backend:

```bash
journalctl -u eventsecure-api.service -f
```

Логи Apache:

```bash
tail -f /var/log/apache2/error.log
```

## Как проверить PostgreSQL на сервере

```bash
PGPASSWORD=eventsecure_password psql -h localhost -U eventsecure -d eventsecure
```

Внутри `psql` можно посмотреть таблицы:

```sql
\dt
```

Выйти из `psql`:

```sql
\q
```

## Как запустить проект локально

1. Установить зависимости:

```bash
npm install
```

2. Подготовить `.env` файлы:

```bash
copy server\.env.example server\.env
copy client\.env.example client\.env
```

3. Запустить PostgreSQL и создать базу `eventsecure` с пользователем `eventsecure`.

Параметры подключения должны совпадать с `server/.env`:

```env
PGHOST=localhost
PGPORT=5432
PGDATABASE=eventsecure
PGUSER=eventsecure
PGPASSWORD=eventsecure_password
```

4. Запустить frontend и backend:

```bash
npm run dev
```

Локальные адреса:

- Сайт: http://localhost:5173
- API health-check: http://localhost:5000/api/health

## Как проверить проект перед сдачей

```bash
npm test
npm run build
```

## Что используется

- Frontend: React + Vite
- Backend: Node.js + Express
- База данных: PostgreSQL
- Mock API не используется
- Авторизация: JWT
- Пароли хранятся в виде bcrypt-хешей
- Валидация ввода: `zod` на backend и проверки форм на frontend
