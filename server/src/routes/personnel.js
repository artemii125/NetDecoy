import { audit, all, insert, one, paginate, run } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { personnelSchema } from "../validation.js";
import { buildEntityWhere, ensureExists } from "../utils/query.js";

export function registerPersonnelRoutes(app) {
  app.get(
    "/api/personnel",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const filter = buildEntityWhere("p", request.query, [
        "event_id",
        "status",
      ]);
      const total = Number(
        (
          await one(
            `SELECT COUNT(*) AS count FROM personnel p ${filter.clause}`,
            filter.params,
          )
        ).count,
      );
      const items = await all(
        `SELECT p.*, e.title AS event_title
       FROM personnel p
       JOIN events e ON e.id = p.event_id
       ${filter.clause}
       ORDER BY p.shift_start ASC
       LIMIT ? OFFSET ?`,
        [...filter.params, limit, offset],
      );

      response.json({ items, page, limit, total });
    }),
  );

  app.post(
    "/api/personnel",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(personnelSchema),
    asyncHandler(async (request, response) => {
      await ensureExists("events", request.body.event_id, "Мероприятие");
      const id = await insert(
        `INSERT INTO personnel (event_id, full_name, role, unit, phone, shift_start, shift_end, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          request.body.event_id,
          request.body.full_name,
          request.body.role,
          request.body.unit,
          request.body.phone,
          request.body.shift_start,
          request.body.shift_end,
          request.body.status,
        ],
      );
      const created = await ensureExists("personnel", id, "Сотрудник");
      await audit(request.user, "personnel", id, "INSERT", null, created);
      await run("UPDATE personnel SET updated_at = updated_at WHERE id = ?", [
        id,
      ]);

      response.status(201).json({ item: created });
    }),
  );

  app.put(
    "/api/personnel/:id",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(personnelSchema),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "personnel",
        request.params.id,
        "Сотрудник",
      );
      await ensureExists("events", request.body.event_id, "Мероприятие");

      await run(
        `UPDATE personnel
       SET event_id = ?, full_name = ?, role = ?, unit = ?, phone = ?,
           shift_start = ?, shift_end = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
        [
          request.body.event_id,
          request.body.full_name,
          request.body.role,
          request.body.unit,
          request.body.phone,
          request.body.shift_start,
          request.body.shift_end,
          request.body.status,
          before.id,
        ],
      );

      const updated = await ensureExists("personnel", before.id, "Сотрудник");
      await audit(
        request.user,
        "personnel",
        before.id,
        "UPDATE",
        before,
        updated,
      );
      await run("UPDATE personnel SET updated_at = updated_at WHERE id = ?", [
        before.id,
      ]);

      response.json({ item: updated });
    }),
  );

  app.delete(
    "/api/personnel/:id",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists(
        "personnel",
        request.params.id,
        "Сотрудник",
      );
      await run("DELETE FROM personnel WHERE id = ?", [before.id]);
      await audit(request.user, "personnel", before.id, "DELETE", before, null);
      await run("UPDATE users SET created_at = created_at WHERE id = ?", [
        request.user.id,
      ]);

      response.status(204).send();
    }),
  );
}
