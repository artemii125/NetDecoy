# Запуск NetDecoy

## Локально

1. `npm install`
2. Создать PostgreSQL базу `netdecoy`:

```powershell
psql -h 127.0.0.1 -U postgres -f scripts/setup-db.sql
```

3. Скопировать `server/.env.example` в `server/.env`
4. Скопировать `client/.env.example` в `client/.env`
5. `npm run dev`

Если PowerShell блокирует `npm`, используйте `npm.cmd install` и `npm.cmd run dev`.

## Логины

- `admin / admin123`
- `analyst / secure123`
- `operator / operator123`

## Проверка

- SPA: http://localhost:5173
- API: http://localhost:5000/api/health
