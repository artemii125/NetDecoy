import { audit, all, insert, one, paginate, run } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { eventSchema } from "../validation.js";
import { buildEventWhere, ensureExists } from "../utils/query.js";

export function registerEventRoutes(app) {
  app.get(
    "/api/events",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const filter = buildEventWhere(request.query);
      const total = Number(
        (
          await one(
            `SELECT COUNT(*) AS count FROM events e ${filter.clause}`,
            filter.params,
          )
        ).count,
      );
      const items = await all(
        `SELECT e.*,
              u.username AS owner_name,
              (SELECT COUNT(*) FROM incidents i WHERE i.event_id = e.id) AS incidents_count,
              (SELECT COUNT(*) FROM security_zones z WHERE z.event_id = e.id) AS zones_count
       FROM events e
       LEFT JOIN users u ON u.id = e.owner_id
       ${filter.clause}
       ORDER BY CASE e.risk_level WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                e.starts_at ASC
       LIMIT ? OFFSET ?`,
        [...filter.params, limit, offset],
      );

      response.json({ items, page, limit, total });
    }),
  );

  app.get(
    "/api/events/:id",
    requireAuth,
    asyncHandler(async (request, response) => {
      await ensureExists("events", request.params.id, "Мероприятие");
      const event = await one(
        `SELECT e.*, u.username AS owner_name
       FROM events e
       LEFT JOIN users u ON u.id = e.owner_id
       WHERE e.id = ?`,
        [Number(request.params.id)],
      );
      const zones = await all(
        "SELECT * FROM security_zones WHERE event_id = ? ORDER BY id",
        [event.id],
      );
      const incidents = await all(
        `SELECT i.*, z.name AS zone_name, p.full_name AS assigned_name
       FROM incidents i
       LEFT JOIN security_zones z ON z.id = i.zone_id
       LEFT JOIN personnel p ON p.id = i.assigned_to
       WHERE i.event_id = ?
       ORDER BY i.reported_at DESC`,
        [event.id],
      );
      const personnel = await all(
        "SELECT * FROM personnel WHERE event_id = ? ORDER BY shift_start",
        [event.id],
      );

      response.json({ item: event, zones, incidents, personnel });
    }),
  );

  app.post(
    "/api/events",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(eventSchema),
    asyncHandler(async (request, response) => {
      const eventId = Number(
        await insert(
          `INSERT INTO events
         (title, category, venue, address, starts_at, ends_at, expected_attendance, access_type, risk_level, status, description, owner_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            request.body.title,
            request.body.category,
            request.body.venue,
            request.body.address,
            request.body.starts_at,
            request.body.ends_at,
            request.body.expected_attendance,
            request.body.access_type,
            request.body.risk_level,
            request.body.status,
            request.body.description,
            request.user.id,
          ],
        ),
      );

      const created = await ensureExists("events", eventId, "Мероприятие");
      await audit(request.user, "events", eventId, "INSERT", null, created);
      await run("UPDATE events SET updated_at = updated_at WHERE id = ?", [
        eventId,
      ]);

      response.status(201).json({ item: created });
    }),
  );

  app.put(
    "/api/events/:id",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(eventSchema),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "events",
        request.params.id,
        "Мероприятие",
      );

      await run(
        `UPDATE events
       SET title = ?, category = ?, venue = ?, address = ?, starts_at = ?, ends_at = ?,
           expected_attendance = ?, access_type = ?, risk_level = ?, status = ?, description = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
        [
          request.body.title,
          request.body.category,
          request.body.venue,
          request.body.address,
          request.body.starts_at,
          request.body.ends_at,
          request.body.expected_attendance,
          request.body.access_type,
          request.body.risk_level,
          request.body.status,
          request.body.description,
          before.id,
        ],
      );

      const updated = await ensureExists("events", before.id, "Мероприятие");
      await audit(request.user, "events", before.id, "UPDATE", before, updated);
      await run("UPDATE events SET updated_at = updated_at WHERE id = ?", [
        before.id,
      ]);

      response.json({ item: updated });
    }),
  );

  app.delete(
    "/api/events/:id",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "events",
        request.params.id,
        "Мероприятие",
      );

      await run("DELETE FROM events WHERE id = ?", [before.id]);
      await audit(request.user, "events", before.id, "DELETE", before, null);
      await run("UPDATE users SET created_at = created_at WHERE id = ?", [
        request.user.id,
      ]);

      response.status(204).send();
    }),
  );
}
