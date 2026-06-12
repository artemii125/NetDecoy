import { one } from "../db.js";
import { HttpError } from "../http.js";

export function readJson(value, fallback = null) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch (_error) {
    return fallback;
  }
}

export function buildWhere(alias, query, fields) {
  const where = [];
  const params = [];

  for (const field of fields) {
    if (query[field] !== undefined && query[field] !== null && query[field] !== "") {
      where.push(`${alias}.${field} = ?`);
      params.push(query[field]);
    }
  }

  return {
    clause: where.length ? `WHERE ${where.join(" AND ")}` : "",
    params,
  };
}

export function buildServiceWhere(query) {
  const where = [];
  const params = [];

  if (query.search) {
    where.push("(s.name ILIKE ? OR s.notes ILIKE ? OR s.service_type ILIKE ?)");
    params.push(`%${query.search}%`, `%${query.search}%`, `%${query.search}%`);
  }

  if (query.service_type) {
    where.push("s.service_type = ?");
    params.push(query.service_type);
  }

  if (query.enabled !== undefined && query.enabled !== "") {
    where.push("s.enabled = ?");
    params.push(query.enabled === "true" || query.enabled === true);
  }

  if (query.risk_level) {
    where.push("s.risk_level = ?");
    params.push(query.risk_level);
  }

  return {
    clause: where.length ? `WHERE ${where.join(" AND ")}` : "",
    params,
  };
}

export function buildAttemptWhere(query) {
  const where = [];
  const params = [];

  if (query.source_ip) {
    where.push("e.source_ip ILIKE ?");
    params.push(`%${query.source_ip}%`);
  }

  for (const field of ["destination_port", "service_type", "risk_level", "event_type"]) {
    if (query[field] !== undefined && query[field] !== null && query[field] !== "") {
      where.push(`e.${field} = ?`);
      params.push(query[field]);
    }
  }

  return {
    clause: where.length ? `WHERE ${where.join(" AND ")}` : "",
    params,
  };
}

export async function ensureExists(table, id, label) {
  const item = await one(`SELECT * FROM ${table} WHERE id = ?`, [Number(id)]);

  if (!item) {
    throw new HttpError(404, `${label} не найден`);
  }

  return item;
}
