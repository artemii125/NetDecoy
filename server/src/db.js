import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

let pool;

function databaseConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
    };
  }

  return {
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || "netdecoy",
    user: process.env.PGUSER || "netdecoy",
    password: process.env.PGPASSWORD || "netdecoy_password",
  };
}

function normalizeSql(sql) {
  let index = 0;
  return sql
    .replace(/\?/g, () => `$${++index}`)
    .replace(/datetime\('now'\)/g, "CURRENT_TIMESTAMP");
}

export async function initDatabase() {
  if (pool) {
    return pool;
  }

  pool = new Pool(databaseConfig());
  await createSchema();
  await seedDatabase();
  return pool;
}

export async function all(sql, params = []) {
  const result = await pool.query(normalizeSql(sql), params);
  return result.rows;
}

export async function one(sql, params = []) {
  const rows = await all(sql, params);
  return rows[0] || null;
}

export async function run(sql, params = []) {
  await pool.query(normalizeSql(sql), params);
}

export async function insert(sql, params = []) {
  const result = await pool.query(`${normalizeSql(sql)} RETURNING id`, params);
  return Number(result.rows[0].id);
}

export function paginate(query) {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export async function audit(user, tableName, recordId, action, beforeState, afterState) {
  await run(
    `INSERT INTO audit_logs (user_id, table_name, record_id, action, before_state, after_state, created_at)
     VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [
      user?.id || null,
      tableName,
      recordId,
      action,
      beforeState ? JSON.stringify(beforeState) : null,
      afterState ? JSON.stringify(afterState) : null,
    ],
  );
}

async function createSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'coordinator', 'operator')),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS decoy_services (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      service_type TEXT NOT NULL CHECK (service_type IN ('ssh', 'ftp', 'telnet', 'http', 'https', 'rdp', 'smb', 'custom')),
      protocol TEXT NOT NULL DEFAULT 'tcp' CHECK (protocol IN ('tcp')),
      listen_port INTEGER NOT NULL UNIQUE CHECK (listen_port BETWEEN 1 AND 65535),
      enabled BOOLEAN NOT NULL DEFAULT TRUE,
      risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
      banner TEXT,
      response_delay_ms INTEGER NOT NULL DEFAULT 150 CHECK (response_delay_ms BETWEEN 0 AND 10000),
      notes TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      last_started_at TIMESTAMPTZ,
      last_error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS detection_rules (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      window_seconds INTEGER NOT NULL CHECK (window_seconds BETWEEN 10 AND 86400),
      min_attempts INTEGER NOT NULL CHECK (min_attempts BETWEEN 1 AND 10000),
      min_distinct_ports INTEGER NOT NULL CHECK (min_distinct_ports BETWEEN 1 AND 65535),
      severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
      enabled BOOLEAN NOT NULL DEFAULT TRUE,
      description TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scan_alerts (
      id SERIAL PRIMARY KEY,
      source_ip TEXT NOT NULL,
      rule_id INTEGER REFERENCES detection_rules(id) ON DELETE SET NULL,
      severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
      status TEXT NOT NULL CHECK (status IN ('open', 'acknowledged', 'closed')),
      attempt_count INTEGER NOT NULL DEFAULT 0,
      distinct_ports INTEGER NOT NULL DEFAULT 0,
      matched_ports TEXT NOT NULL DEFAULT '[]',
      first_seen_at TIMESTAMPTZ NOT NULL,
      last_seen_at TIMESTAMPTZ NOT NULL,
      summary TEXT NOT NULL,
      acknowledged_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scan_events (
      id SERIAL PRIMARY KEY,
      service_id INTEGER REFERENCES decoy_services(id) ON DELETE SET NULL,
      source_ip TEXT NOT NULL,
      source_port INTEGER CHECK (source_port BETWEEN 0 AND 65535),
      destination_port INTEGER NOT NULL CHECK (destination_port BETWEEN 1 AND 65535),
      service_type TEXT NOT NULL,
      protocol TEXT NOT NULL DEFAULT 'tcp',
      event_type TEXT NOT NULL CHECK (event_type IN ('connection', 'payload', 'closed', 'error', 'manual')),
      risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
      payload_preview TEXT,
      bytes_received INTEGER NOT NULL DEFAULT 0,
      bytes_sent INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      table_name TEXT NOT NULL,
      record_id INTEGER,
      action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'RELOAD', 'STARTUP', 'ALERT')),
      before_state TEXT,
      after_state TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_action_check;
    ALTER TABLE audit_logs
      ADD CONSTRAINT audit_logs_action_check
      CHECK (action IN ('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'RELOAD', 'STARTUP', 'ALERT'));

    CREATE INDEX IF NOT EXISTS idx_decoy_services_enabled ON decoy_services(enabled);
    CREATE INDEX IF NOT EXISTS idx_scan_events_created_at ON scan_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_scan_events_source_ip ON scan_events(source_ip);
    CREATE INDEX IF NOT EXISTS idx_scan_events_destination_port ON scan_events(destination_port);
    CREATE INDEX IF NOT EXISTS idx_scan_alerts_status ON scan_alerts(status);
    CREATE INDEX IF NOT EXISTS idx_scan_alerts_source_ip ON scan_alerts(source_ip);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
  `);
}

async function seedDatabase() {
  const usersCount = Number((await one("SELECT COUNT(*) AS count FROM users")).count);

  if (usersCount === 0) {
    const adminHash = await bcrypt.hash("admin123", 10);
    const analystHash = await bcrypt.hash("secure123", 10);
    const operatorHash = await bcrypt.hash("operator123", 10);

    await run(
      `INSERT INTO users (username, email, password_hash, role) VALUES
       (?, ?, ?, 'admin'),
       (?, ?, ?, 'coordinator'),
       (?, ?, ?, 'operator')`,
      [
        "admin",
        "admin@netdecoy.local",
        adminHash,
        "analyst",
        "analyst@netdecoy.local",
        analystHash,
        "operator",
        "operator@netdecoy.local",
        operatorHash,
      ],
    );
  }

  const admin = await one("SELECT id FROM users WHERE username = 'admin' LIMIT 1");
  const adminId = admin?.id || null;

  const servicesCount = Number((await one("SELECT COUNT(*) AS count FROM decoy_services")).count);

  if (servicesCount === 0) {
    await run(
      `INSERT INTO decoy_services
       (name, service_type, protocol, listen_port, enabled, risk_level, banner, response_delay_ms, notes, created_by)
       VALUES
       (?, ?, 'tcp', ?, TRUE, ?, ?, 120, ?, ?),
       (?, ?, 'tcp', ?, TRUE, ?, ?, 100, ?, ?),
       (?, ?, 'tcp', ?, TRUE, ?, ?, 80, ?, ?),
       (?, ?, 'tcp', ?, TRUE, ?, ?, 150, ?, ?),
       (?, ?, 'tcp', ?, TRUE, ?, ?, 200, ?, ?)`,
      [
        "SSH-приманка",
        "ssh",
        2222,
        "high",
        "SSH-2.0-OpenSSH_7.2p2 Ubuntu-4ubuntu2.10\r\n",
        "Имитирует старый SSH-сервер.",
        adminId,
        "FTP-приманка",
        "ftp",
        2121,
        "medium",
        "220 vsFTPd 2.3.4 ready\r\n",
        "Баннер старой версии FTP.",
        adminId,
        "Telnet-приманка",
        "telnet",
        2323,
        "critical",
        "login: ",
        "Фиксирует обращения к небезопасному Telnet.",
        adminId,
        "HTTP-приманка",
        "http",
        8080,
        "medium",
        "HTTP/1.1 200 OK\r\nServer: Apache/2.4.49\r\nContent-Length: 18\r\n\r\nadmin panel locked",
        "Имитирует веб-панель с устаревшим сервером.",
        adminId,
        "RDP-приманка",
        "rdp",
        3389,
        "high",
        "",
        "Регистрирует попытки подключения к удаленному рабочему столу.",
        adminId,
      ],
    );
  }

  const rulesCount = Number((await one("SELECT COUNT(*) AS count FROM detection_rules")).count);

  if (rulesCount === 0) {
    await run(
      `INSERT INTO detection_rules
       (name, window_seconds, min_attempts, min_distinct_ports, severity, enabled, description, created_by)
       VALUES
       (?, ?, ?, ?, ?, TRUE, ?, ?),
       (?, ?, ?, ?, ?, TRUE, ?, ?)`,
      [
        "Горизонтальное сканирование портов",
        300,
        4,
        3,
        "high",
        "Один IP обращается к нескольким портам приманки за короткий период.",
        adminId,
        "Интенсивный перебор подключений",
        120,
        8,
        1,
        "medium",
        "Один IP быстро повторяет подключения к одному или нескольким сервисам.",
        adminId,
      ],
    );
  }

  const eventsCount = Number((await one("SELECT COUNT(*) AS count FROM scan_events")).count);

  if (eventsCount === 0) {
    await run(
      `INSERT INTO scan_events
       (service_id, source_ip, source_port, destination_port, service_type, protocol, event_type, risk_level, payload_preview, bytes_received, bytes_sent, created_at)
       VALUES
       ((SELECT id FROM decoy_services WHERE listen_port = 2222 LIMIT 1), '10.0.4.18', 51344, 2222, 'ssh', 'tcp', 'connection', 'high', NULL, 0, 38, CURRENT_TIMESTAMP - INTERVAL '18 minutes'),
       ((SELECT id FROM decoy_services WHERE listen_port = 2121 LIMIT 1), '10.0.4.18', 51345, 2121, 'ftp', 'tcp', 'connection', 'medium', NULL, 0, 23, CURRENT_TIMESTAMP - INTERVAL '17 minutes'),
       ((SELECT id FROM decoy_services WHERE listen_port = 2323 LIMIT 1), '10.0.4.18', 51346, 2323, 'telnet', 'tcp', 'connection', 'critical', NULL, 0, 7, CURRENT_TIMESTAMP - INTERVAL '16 minutes'),
       ((SELECT id FROM decoy_services WHERE listen_port = 8080 LIMIT 1), '192.168.12.77', 42100, 8080, 'http', 'tcp', 'payload', 'medium', 'GET /admin HTTP/1.1', 20, 76, CURRENT_TIMESTAMP - INTERVAL '6 minutes'),
       ((SELECT id FROM decoy_services WHERE listen_port = 3389 LIMIT 1), '172.20.1.44', 51011, 3389, 'rdp', 'tcp', 'connection', 'high', NULL, 0, 0, CURRENT_TIMESTAMP - INTERVAL '3 minutes')`,
    );
  }

  const alertsCount = Number((await one("SELECT COUNT(*) AS count FROM scan_alerts")).count);

  if (alertsCount === 0) {
    await run(
      `INSERT INTO scan_alerts
       (source_ip, rule_id, severity, status, attempt_count, distinct_ports, matched_ports, first_seen_at, last_seen_at, summary)
       VALUES
       ('10.0.4.18', (SELECT id FROM detection_rules WHERE name = 'Горизонтальное сканирование портов' LIMIT 1), 'high', 'open', 3, 3, '[2222,2121,2323]', CURRENT_TIMESTAMP - INTERVAL '18 minutes', CURRENT_TIMESTAMP - INTERVAL '16 minutes', 'IP-адрес 10.0.4.18 обратился к трем разным портам приманки за короткий период.')`,
    );
  }
}
