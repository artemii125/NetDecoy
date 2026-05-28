#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

mkdir -p logs

cp server/.env.practice2.example server/.env
cp client/.env.practice2.example client/.env

bash scripts/practice2-stop.sh >/dev/null 2>&1 || true

if ! command -v psql >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update
  apt-get install -y postgresql postgresql-contrib
fi

systemctl enable postgresql >/dev/null
systemctl start postgresql

runuser -u postgres -- psql -v ON_ERROR_STOP=1 <<'SQL'
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'eventsecure') THEN
    CREATE ROLE eventsecure LOGIN PASSWORD 'eventsecure_password';
  ELSE
    ALTER ROLE eventsecure WITH LOGIN PASSWORD 'eventsecure_password';
  END IF;
END
$$;
SQL

if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'eventsecure'" | grep -q 1; then
  runuser -u postgres -- createdb -O eventsecure eventsecure
fi

npm install
npm run build --workspace client

rm -rf /var/www/html/*
cp -r client/dist/* /var/www/html/

cat >/etc/apache2/sites-available/000-default.conf <<'APACHE'
<VirtualHost *:80>
    ServerAdmin webmaster@localhost
    DocumentRoot /var/www/html

    <Directory /var/www/html>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
        FallbackResource /index.html
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/error.log
    CustomLog ${APACHE_LOG_DIR}/access.log combined
</VirtualHost>
APACHE

systemctl reload apache2

cat >/etc/systemd/system/eventsecure-api.service <<SYSTEMD
[Unit]
Description=EventSecure lab API
After=network.target

[Service]
Type=simple
WorkingDirectory=$ROOT_DIR/server
ExecStart=/usr/bin/node $ROOT_DIR/server/src/index.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
SYSTEMD

systemctl daemon-reload
systemctl enable eventsecure-api.service >/dev/null
systemctl restart eventsecure-api.service

sleep 2

systemctl --no-pager --full status eventsecure-api.service > logs/server.log 2>&1 || true

echo "Backend:  http://217.71.129.139:5698/api/health"
echo "Frontend: http://217.71.129.139:5350"
echo "Logs:     logs/server.log, journalctl -u eventsecure-api.service -f, /var/log/apache2/error.log"
