import bcrypt from 'bcryptjs';
import pg from 'pg';

const { Pool } = pg;

let pool;

function databaseConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL
    };
  }

  return {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'eventsecure',
    user: process.env.PGUSER || 'eventsecure',
    password: process.env.PGPASSWORD || 'eventsecure_password'
  };
}

function normalizeSql(sql) {
  let index = 0;
  return sql
    .replace(/\?/g, () => `$${++index}`)
    .replace(/datetime\('now'\)/g, 'CURRENT_TIMESTAMP');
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
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 8, 1), 50);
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
      afterState ? JSON.stringify(afterState) : null
    ]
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      venue TEXT NOT NULL,
      address TEXT NOT NULL,
      starts_at TEXT NOT NULL,
      ends_at TEXT NOT NULL,
      expected_attendance INTEGER NOT NULL,
      access_type TEXT NOT NULL CHECK (access_type IN ('internal', 'external')),
      risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
      status TEXT NOT NULL CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
      description TEXT NOT NULL,
      owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS security_zones (
      id SERIAL PRIMARY KEY,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      zone_type TEXT NOT NULL CHECK (zone_type IN ('perimeter', 'entry', 'stage', 'backstage', 'evacuation', 'medical', 'parking')),
      capacity INTEGER NOT NULL DEFAULT 0,
      responsible_unit TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('ready', 'limited', 'closed')),
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS personnel (
      id SERIAL PRIMARY KEY,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL,
      unit TEXT NOT NULL,
      phone TEXT NOT NULL,
      shift_start TEXT NOT NULL,
      shift_end TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('scheduled', 'on_shift', 'standby', 'off_shift')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id SERIAL PRIMARY KEY,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      zone_id INTEGER REFERENCES security_zones(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      incident_type TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
      status TEXT NOT NULL CHECK (status IN ('new', 'in_progress', 'resolved', 'false_alarm')),
      reported_at TEXT NOT NULL,
      description TEXT NOT NULL,
      response_summary TEXT,
      assigned_to INTEGER REFERENCES personnel(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      table_name TEXT NOT NULL,
      record_id INTEGER NOT NULL,
      action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE', 'LOGIN')),
      before_state TEXT,
      after_state TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
    CREATE INDEX IF NOT EXISTS idx_events_access_type ON events(access_type);
    CREATE INDEX IF NOT EXISTS idx_events_risk_level ON events(risk_level);
    CREATE INDEX IF NOT EXISTS idx_zones_event_id ON security_zones(event_id);
    CREATE INDEX IF NOT EXISTS idx_personnel_event_id ON personnel(event_id);
    CREATE INDEX IF NOT EXISTS idx_incidents_event_id ON incidents(event_id);
    CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
    CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at);
  `);
}

async function seedDatabase() {
  const usersCount = Number((await one('SELECT COUNT(*) AS count FROM users')).count);

  if (usersCount > 0) {
    return;
  }

  const adminHash = await bcrypt.hash('admin123', 10);
  const coordinatorHash = await bcrypt.hash('secure123', 10);
  const operatorHash = await bcrypt.hash('operator123', 10);

  await run(
    `INSERT INTO users (username, email, password_hash, role) VALUES
     (?, ?, ?, ?),
     (?, ?, ?, ?),
     (?, ?, ?, ?)`,
    [
      'admin',
      'admin@events.local',
      adminHash,
      'admin',
      'coordinator',
      'coordinator@events.local',
      coordinatorHash,
      'coordinator',
      'operator',
      'operator@events.local',
      operatorHash,
      'operator'
    ]
  );

  const admin = await one('SELECT id FROM users WHERE username = ?', ['admin']);

  const eventSeed = [
    [
      'Закрытый форум по информационной безопасности',
      'Деловое внутреннее мероприятие',
      'Конференц-центр НГТУ',
      'Новосибирск, проспект Карла Маркса, 20',
      '2026-06-15T09:00',
      '2026-06-15T18:30',
      480,
      'internal',
      'medium',
      'planned',
      'Внутренний форум для сотрудников и приглашенных экспертов. Требуется контроль доступа по спискам и защита служебных зон.',
      admin.id
    ],
    [
      'Городской open-air концерт',
      'Открытое массовое мероприятие',
      'Михайловская набережная',
      'Новосибирск, Михайловская набережная',
      '2026-07-05T14:00',
      '2026-07-05T23:00',
      15000,
      'external',
      'high',
      'active',
      'Открытый концерт с несколькими входными группами, внешним периметром, медпунктом и зонами эвакуации.',
      admin.id
    ],
    [
      'Матч студенческой лиги',
      'Спортивное мероприятие',
      'Стадион Сибсельмаш',
      'Новосибирск, ул. Парк культуры, 1',
      '2026-08-21T16:00',
      '2026-08-21T20:00',
      3200,
      'external',
      'medium',
      'planned',
      'Спортивное мероприятие с контролем трибун, гостевых секторов, периметра и парковочной зоны.',
      admin.id
    ],
    [
      'Корпоративная стратегическая сессия',
      'Внутренняя встреча',
      'Бизнес-центр River Park',
      'Новосибирск, ул. Большевистская, 12',
      '2026-09-10T10:00',
      '2026-09-10T17:00',
      180,
      'internal',
      'low',
      'planned',
      'Закрытая встреча руководителей с проверкой бейджей, контролем переговорных и ограничением доступа посетителей.',
      admin.id
    ]
  ];

  for (const event of eventSeed) {
    await run(
      `INSERT INTO events
       (title, category, venue, address, starts_at, ends_at, expected_attendance, access_type, risk_level, status, description, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      event
    );
  }

  const zones = [
    [1, 'Главный вход A', 'entry', 350, 'Пост контроля доступа N1', 'ready', 'Проверка бейджей и списков участников.'],
    [1, 'Служебный коридор', 'backstage', 80, 'Внутренняя охрана', 'ready', 'Доступ только для организаторов и докладчиков.'],
    [2, 'Внешний периметр', 'perimeter', 15000, 'Патрульная группа', 'limited', 'Усилить патрулирование за 2 часа до открытия.'],
    [2, 'Входная группа Север', 'entry', 6000, 'Досмотровая группа', 'ready', 'Рамки металлодетекторов, ручной досмотр, турникеты.'],
    [2, 'Сцена и backstage', 'stage', 500, 'Группа сопровождения артистов', 'ready', 'Пропускной режим по аккредитации.'],
    [2, 'Медицинский пункт', 'medical', 120, 'Бригада скорой помощи', 'ready', 'Две бригады и резерв носилок.'],
    [3, 'Гостевой сектор', 'entry', 800, 'Стюарды сектора B', 'ready', 'Раздельный проход болельщиков.'],
    [3, 'Парковка P1', 'parking', 650, 'ДПС и парковочная служба', 'limited', 'Нужны дополнительные конусы и указатели.']
  ];

  for (const zone of zones) {
    await run(
      `INSERT INTO security_zones (event_id, name, zone_type, capacity, responsible_unit, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      zone
    );
  }

  const personnel = [
    [1, 'Смирнов Павел Андреевич', 'Координатор безопасности', 'Штаб мероприятия', '+7 913 000-11-22', '2026-06-15T08:00', '2026-06-15T19:00', 'scheduled'],
    [1, 'Орлова Мария Сергеевна', 'Оператор контроля доступа', 'Пост N1', '+7 913 000-22-33', '2026-06-15T08:30', '2026-06-15T18:30', 'scheduled'],
    [2, 'Ким Алексей Викторович', 'Начальник периметра', 'Патрульная группа', '+7 913 100-10-10', '2026-07-05T11:00', '2026-07-06T00:30', 'on_shift'],
    [2, 'Лебедева Анна Олеговна', 'Медицинский координатор', 'Медпункт', '+7 913 100-20-20', '2026-07-05T12:00', '2026-07-06T00:00', 'on_shift'],
    [2, 'Егоров Илья Денисович', 'Старший досмотровой группы', 'Вход Север', '+7 913 100-30-30', '2026-07-05T12:00', '2026-07-05T23:30', 'standby'],
    [3, 'Поляков Артем Игоревич', 'Старший стюард', 'Сектор B', '+7 913 200-10-10', '2026-08-21T14:00', '2026-08-21T21:00', 'scheduled']
  ];

  for (const member of personnel) {
    await run(
      `INSERT INTO personnel (event_id, full_name, role, unit, phone, shift_start, shift_end, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      member
    );
  }

  const incidents = [
    [
      2,
      3,
      'Скопление людей у западного ограждения',
      'crowd_density',
      'high',
      'in_progress',
      '2026-07-05T17:20',
      'Камеры показали плотный поток у западного ограждения. Требуется перераспределение входов и открытие дополнительного коридора.',
      'Патрульная группа перенаправляет поток, координатор проверяет свободную ширину прохода.',
      3
    ],
    [
      2,
      4,
      'Попытка прохода без аккредитации',
      'access_violation',
      'medium',
      'resolved',
      '2026-07-05T15:05',
      'Посетитель пытался пройти через служебный коридор с чужим бейджем.',
      'Доступ заблокирован, бейдж изъят, запись внесена в журнал.',
      5
    ],
    [
      1,
      2,
      'Открытая служебная дверь',
      'perimeter_gap',
      'low',
      'resolved',
      '2026-06-15T10:40',
      'Служебная дверь на втором этаже оставалась открытой после доставки оборудования.',
      'Дверь закрыта, ответственный проинструктирован.',
      1
    ]
  ];

  for (const incident of incidents) {
    await run(
      `INSERT INTO incidents
       (event_id, zone_id, title, incident_type, severity, status, reported_at, description, response_summary, assigned_to)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      incident
    );
  }
}
