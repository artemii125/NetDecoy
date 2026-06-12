import { all, audit, insert, one, paginate, run } from "../db.js";
import { asyncHandler, HttpError } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ensureExists } from "../utils/query.js";
import { ruleSchema } from "../validation.js";

export function registerRuleRoutes(app) {
  app.get(
    "/api/rules",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const total = Number((await one("SELECT COUNT(*) AS count FROM detection_rules")).count);
      const items = await all(
        `SELECT r.*, u.username AS created_by_name
         FROM detection_rules r
         LEFT JOIN users u ON u.id = r.created_by
         ORDER BY r.enabled DESC, r.severity DESC, r.id ASC
         LIMIT ? OFFSET ?`,
        [limit, offset],
      );

      response.json({ items, page, limit, total });
    }),
  );

  app.post(
    "/api/rules",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(ruleSchema),
    asyncHandler(async (request, response) => {
      const existing = await one("SELECT id FROM detection_rules WHERE name = ?", [request.body.name]);

      if (existing) {
        throw new HttpError(409, "Правило с таким названием уже существует");
      }

      const id = await insert(
        `INSERT INTO detection_rules
         (name, window_seconds, min_attempts, min_distinct_ports, severity, enabled, description, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          request.body.name,
          request.body.window_seconds,
          request.body.min_attempts,
          request.body.min_distinct_ports,
          request.body.severity,
          request.body.enabled,
          request.body.description,
          request.user.id,
        ],
      );
      const created = await ensureExists("detection_rules", id, "Правило");
      await audit(request.user, "detection_rules", id, "INSERT", null, created);

      response.status(201).json({ item: created });
    }),
  );

  app.put(
    "/api/rules/:id",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(ruleSchema),
    asyncHandler(async (request, response) => {
      const before = await ensureExists("detection_rules", request.params.id, "Правило");
      const duplicate = await one(
        "SELECT id FROM detection_rules WHERE name = ? AND id != ?",
        [request.body.name, before.id],
      );

      if (duplicate) {
        throw new HttpError(409, "Правило с таким названием уже существует");
      }

      await run(
        `UPDATE detection_rules
         SET name = ?, window_seconds = ?, min_attempts = ?, min_distinct_ports = ?,
             severity = ?, enabled = ?, description = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          request.body.name,
          request.body.window_seconds,
          request.body.min_attempts,
          request.body.min_distinct_ports,
          request.body.severity,
          request.body.enabled,
          request.body.description,
          before.id,
        ],
      );
      const updated = await ensureExists("detection_rules", before.id, "Правило");
      await audit(request.user, "detection_rules", before.id, "UPDATE", before, updated);

      response.json({ item: updated });
    }),
  );

  app.delete(
    "/api/rules/:id",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists("detection_rules", request.params.id, "Правило");
      await run("DELETE FROM detection_rules WHERE id = ?", [before.id]);
      await audit(request.user, "detection_rules", before.id, "DELETE", before, null);

      response.status(204).send();
    }),
  );
}
