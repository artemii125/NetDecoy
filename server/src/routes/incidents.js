import { audit, all, insert, one, paginate, run } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { incidentSchema } from "../validation.js";
import { buildEntityWhere, ensureExists } from "../utils/query.js";

export function registerIncidentRoutes(app) {
  app.get(
    "/api/incidents",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const filter = buildEntityWhere("i", request.query, [
        "event_id",
        "status",
        "severity",
      ]);
      const total = Number(
        (
          await one(
            `SELECT COUNT(*) AS count FROM incidents i ${filter.clause}`,
            filter.params,
          )
        ).count,
      );
      const items = await all(
        `SELECT i.*, e.title AS event_title, z.name AS zone_name, p.full_name AS assigned_name
       FROM incidents i
       JOIN events e ON e.id = i.event_id
       LEFT JOIN security_zones z ON z.id = i.zone_id
       LEFT JOIN personnel p ON p.id = i.assigned_to
       ${filter.clause}
       ORDER BY CASE i.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                i.reported_at DESC
       LIMIT ? OFFSET ?`,
        [...filter.params, limit, offset],
      );

      response.json({ items, page, limit, total });
    }),
  );

  app.get(
    "/api/incidents/:id",
    requireAuth,
    asyncHandler(async (request, response) => {
      await ensureExists("incidents", request.params.id, "Инцидент");
      const item = await one(
        `SELECT i.*, e.title AS event_title, z.name AS zone_name, p.full_name AS assigned_name
         FROM incidents i
         JOIN events e ON e.id = i.event_id
         LEFT JOIN security_zones z ON z.id = i.zone_id
         LEFT JOIN personnel p ON p.id = i.assigned_to
         WHERE i.id = ?`,
        [Number(request.params.id)],
      );

      response.json({ item });
    }),
  );

  app.post(
    "/api/incidents",
    requireAuth,
    requireRole("admin", "coordinator", "operator"),
    validate(incidentSchema),
    asyncHandler(async (request, response) => {
      await ensureExists("events", request.body.event_id, "Мероприятие");

      if (request.body.zone_id) {
        await ensureExists("security_zones", request.body.zone_id, "Зона");
      }

      if (request.body.assigned_to) {
        await ensureExists("personnel", request.body.assigned_to, "Сотрудник");
      }

      const id = await insert(
        `INSERT INTO incidents
       (event_id, zone_id, title, incident_type, severity, status, reported_at, description, response_summary, assigned_to)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          request.body.event_id,
          request.body.zone_id,
          request.body.title,
          request.body.incident_type,
          request.body.severity,
          request.body.status,
          request.body.reported_at,
          request.body.description,
          request.body.response_summary,
          request.body.assigned_to,
        ],
      );
      const created = await ensureExists("incidents", id, "Инцидент");
      await audit(request.user, "incidents", id, "INSERT", null, created);
      await run("UPDATE incidents SET updated_at = updated_at WHERE id = ?", [
        id,
      ]);

      response.status(201).json({ item: created });
    }),
  );

  app.put(
    "/api/incidents/:id",
    requireAuth,
    requireRole("admin", "coordinator", "operator"),
    validate(incidentSchema),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "incidents",
        request.params.id,
        "Инцидент",
      );
      await ensureExists("events", request.body.event_id, "Мероприятие");

      if (request.body.zone_id) {
        await ensureExists("security_zones", request.body.zone_id, "Зона");
      }

      if (request.body.assigned_to) {
        await ensureExists("personnel", request.body.assigned_to, "Сотрудник");
      }

      await run(
        `UPDATE incidents
       SET event_id = ?, zone_id = ?, title = ?, incident_type = ?, severity = ?, status = ?,
           reported_at = ?, description = ?, response_summary = ?, assigned_to = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
        [
          request.body.event_id,
          request.body.zone_id,
          request.body.title,
          request.body.incident_type,
          request.body.severity,
          request.body.status,
          request.body.reported_at,
          request.body.description,
          request.body.response_summary,
          request.body.assigned_to,
          before.id,
        ],
      );

      const updated = await ensureExists("incidents", before.id, "Инцидент");
      await audit(
        request.user,
        "incidents",
        before.id,
        "UPDATE",
        before,
        updated,
      );
      await run("UPDATE incidents SET updated_at = updated_at WHERE id = ?", [
        before.id,
      ]);

      response.json({ item: updated });
    }),
  );

  app.delete(
    "/api/incidents/:id",
    requireAuth,
    requireRole("admin", "coordinator"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "incidents",
        request.params.id,
        "Инцидент",
      );
      await run("DELETE FROM incidents WHERE id = ?", [before.id]);
      await audit(request.user, "incidents", before.id, "DELETE", before, null);
      await run("UPDATE users SET created_at = created_at WHERE id = ?", [
        request.user.id,
      ]);

      response.status(204).send();
    }),
  );
}
