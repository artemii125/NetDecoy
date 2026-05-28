import { one } from '../db.js';
import { HttpError } from '../http.js';

export function readJson(value) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch (_error) {
    return value;
  }
}

export function buildEventWhere(query) {
  const where = [];
  const params = [];

  if (query.search) {
    where.push('(e.title LIKE ? OR e.venue LIKE ? OR e.description LIKE ?)');
    params.push(`%${query.search}%`, `%${query.search}%`, `%${query.search}%`);
  }

  for (const field of ['status', 'access_type', 'risk_level']) {
    if (query[field]) {
      where.push(`e.${field} = ?`);
      params.push(query[field]);
    }
  }

  return {
    clause: where.length ? `WHERE ${where.join(' AND ')}` : '',
    params
  };
}

export function buildEntityWhere(alias, query, fields) {
  const where = [];
  const params = [];

  for (const field of fields) {
    if (query[field]) {
      where.push(`${alias}.${field} = ?`);
      params.push(query[field]);
    }
  }

  return {
    clause: where.length ? `WHERE ${where.join(' AND ')}` : '',
    params
  };
}

export async function ensureExists(table, id, label) {
  const item = await one(`SELECT * FROM ${table} WHERE id = ?`, [Number(id)]);

  if (!item) {
    throw new HttpError(404, `${label} не найден`);
  }

  return item;
}
