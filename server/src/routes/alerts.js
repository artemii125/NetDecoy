import { all, audit, one, paginate, run } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ensureExists, readJson } from "../utils/query.js";
import { alertUpdateSchema } from "../validation.js";

function serializeAlert(alert) {
  return alert
    ? {
        ...alert,
        matched_ports: readJson(alert.matched_ports, []),
      }
    : null;
}

export function registerAlertRoutes(app) {
  app.get(
    "/api/alerts",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const where = [];
      const params = [];

      for (const field of ["status", "severity"]) {
        if (request.query[field]) {
          where.push(`a.${field} = ?`);
          params.push(request.query[field]);
        }
      }

      if (request.query.source_ip) {
        where.push("a.source_ip ILIKE ?");
        params.push(`%${request.query.source_ip}%`);
      }

      const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const total = Number(
        (await one(`SELECT COUNT(*) AS count FROM scan_alerts a ${clause}`, params)).count,
      );
      const rows = await all(
        `SELECT a.*, r.name AS rule_name, u.username AS acknowledged_by_name
         FROM scan_alerts a
         LEFT JOIN detection_rules r ON r.id = a.rule_id
         LEFT JOIN users u ON u.id = a.acknowledged_by
         ${clause}
         ORDER BY CASE a.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                  a.updated_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset],
      );

      response.json({ items: rows.map(serializeAlert), page, limit, total });
    }),
  );

  app.get(
    "/api/alerts/:id",
    requireAuth,
    asyncHandler(async (request, response) => {
      const row = await one(
        `SELECT a.*, r.name AS rule_name, u.username AS acknowledged_by_name
         FROM scan_alerts a
         LEFT JOIN detection_rules r ON r.id = a.rule_id
         LEFT JOIN users u ON u.id = a.acknowledged_by
         WHERE a.id = ?`,
        [Number(request.params.id)],
      );

      if (!row) {
        await ensureExists("scan_alerts", request.params.id, "Алерт");
      }

      const alert = serializeAlert(row);
      const events = await all(
        `SELECT e.*, s.name AS service_name
         FROM scan_events e
         LEFT JOIN decoy_services s ON s.id = e.service_id
         WHERE e.source_ip = ?
         ORDER BY e.created_at DESC
         LIMIT 30`,
        [alert.source_ip],
      );

      response.json({ item: alert, events });
    }),
  );

  app.put(
    "/api/alerts/:id",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(alertUpdateSchema),
    asyncHandler(async (request, response) => {
      const before = await ensureExists("scan_alerts", request.params.id, "Алерт");
      await run(
        `UPDATE scan_alerts
         SET status = ?, acknowledged_by = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [request.body.status, request.user.id, before.id],
      );
      const updated = await ensureExists("scan_alerts", before.id, "Алерт");
      await audit(request.user, "scan_alerts", before.id, "UPDATE", before, updated);

      response.json({ item: serializeAlert(updated) });
    }),
  );

  app.delete(
    "/api/alerts/:id",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists("scan_alerts", request.params.id, "Алерт");
      await run("DELETE FROM scan_alerts WHERE id = ?", [before.id]);
      await audit(request.user, "scan_alerts", before.id, "DELETE", before, null);

      response.status(204).send();
    }),
  );
}
