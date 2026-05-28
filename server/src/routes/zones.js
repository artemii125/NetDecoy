import { audit, all, insert, one, paginate, run } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { zoneSchema } from "../validation.js";
import { buildEntityWhere, ensureExists } from "../utils/query.js";

export function registerZoneRoutes(app) {
  app.get(
    "/api/zones",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const filter = buildEntityWhere("z", request.query, [
        "event_id",
        "status",
        "zone_type",
      ]);
      const total = Number(
        (
          await one(
            `SELECT COUNT(*) AS count FROM security_zones z ${filter.clause}`,
            filter.params,
          )
        ).count,
      );
      const items = await all(
        `SELECT z.*, e.title AS event_title
       FROM security_zones z
       JOIN events e ON e.id = z.event_id
       ${filter.clause}
       ORDER BY z.event_id, z.id
       LIMIT ? OFFSET ?`,
        [...filter.params, limit, offset],
      );

      response.json({ items, page, limit, total });
    }),
  );

  app.post(
    "/api/zones",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(zoneSchema),
    asyncHandler(async (request, response) => {
      await ensureExists("events", request.body.event_id, "Мероприятие");
      const id = await insert(
        `INSERT INTO security_zones (event_id, name, zone_type, capacity, responsible_unit, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          request.body.event_id,
          request.body.name,
          request.body.zone_type,
          request.body.capacity,
          request.body.responsible_unit,
          request.body.status,
          request.body.notes,
        ],
      );
      const created = await ensureExists("security_zones", id, "Зона");
      await audit(request.user, "security_zones", id, "INSERT", null, created);
      await run(
        "UPDATE security_zones SET updated_at = updated_at WHERE id = ?",
        [id],
      );

      response.status(201).json({ item: created });
    }),
  );

  app.put(
    "/api/zones/:id",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(zoneSchema),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "security_zones",
        request.params.id,
        "Зона",
      );
      await ensureExists("events", request.body.event_id, "Мероприятие");

      await run(
        `UPDATE security_zones
       SET event_id = ?, name = ?, zone_type = ?, capacity = ?, responsible_unit = ?,
           status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
        [
          request.body.event_id,
          request.body.name,
          request.body.zone_type,
          request.body.capacity,
          request.body.responsible_unit,
          request.body.status,
          request.body.notes,
          before.id,
        ],
      );

      const updated = await ensureExists("security_zones", before.id, "Зона");
      await audit(
        request.user,
        "security_zones",
        before.id,
        "UPDATE",
        before,
        updated,
      );
      await run(
        "UPDATE security_zones SET updated_at = updated_at WHERE id = ?",
        [before.id],
      );

      response.json({ item: updated });
    }),
  );

  app.delete(
    "/api/zones/:id",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "security_zones",
        request.params.id,
        "Зона",
      );
      await run("DELETE FROM security_zones WHERE id = ?", [before.id]);
      await audit(
        request.user,
        "security_zones",
        before.id,
        "DELETE",
        before,
        null,
      );
      await run("UPDATE users SET created_at = created_at WHERE id = ?", [
        request.user.id,
      ]);

      response.status(204).send();
    }),
  );
}
