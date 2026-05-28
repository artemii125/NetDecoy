import test from 'node:test';
import assert from 'node:assert/strict';
import { eventSchema, loginSchema } from '../src/validation.js';

test('event schema accepts a valid mass event', () => {
  const parsed = eventSchema.parse({
    title: 'Городской фестиваль безопасности',
    category: 'Открытое мероприятие',
    venue: 'Михайловская набережная',
    address: 'Новосибирск, Михайловская набережная',
    starts_at: '2026-06-12T12:00',
    ends_at: '2026-06-12T22:00',
    expected_attendance: '15000',
    access_type: 'external',
    risk_level: 'high',
    status: 'planned',
    description: 'Мероприятие с несколькими входными группами и внешним периметром.'
  });

  assert.equal(parsed.expected_attendance, 15000);
  assert.equal(parsed.access_type, 'external');
});

test('event schema rejects unsupported risk levels', () => {
  const result = eventSchema.safeParse({
    title: 'Тестовое мероприятие',
    category: 'Тест',
    venue: 'Площадка',
    address: 'Новосибирск, ул. Тестовая, 1',
    starts_at: '2026-06-12T12:00',
    ends_at: '2026-06-12T22:00',
    expected_attendance: 1000,
    access_type: 'internal',
    risk_level: 'unknown',
    status: 'planned',
    description: 'Проверка валидации уровня риска мероприятия.'
  });

  assert.equal(result.success, false);
});

test('login schema requires a non-empty identity and password', () => {
  assert.equal(loginSchema.safeParse({ identity: 'admin', password: 'admin123' }).success, true);
  assert.equal(loginSchema.safeParse({ identity: '', password: '123' }).success, false);
});
