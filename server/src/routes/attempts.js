import { all, audit, one, paginate, run } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { buildAttemptWhere, ensureExists } from "../utils/query.js";

export function registerAttemptRoutes(app) {
  app.get(
    "/api/attempts",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const filter = buildAttemptWhere(request.query);
      const total = Number(
        (await one(`SELECT COUNT(*) AS count FROM scan_events e ${filter.clause}`, filter.params)).count,
      );
      const items = await all(
        `SELECT e.*, s.name AS service_name
         FROM scan_events e
         LEFT JOIN decoy_services s ON s.id = e.service_id
         ${filter.clause}
         ORDER BY e.created_at DESC
         LIMIT ? OFFSET ?`,
        [...filter.params, limit, offset],
      );

      response.json({ items, page, limit, total });
    }),
  );

  app.get(
    "/api/attempts/:id",
    requireAuth,
    asyncHandler(async (request, response) => {
      const item = await one(
        `SELECT e.*, s.name AS service_name, s.banner, s.notes AS service_notes
         FROM scan_events e
         LEFT JOIN decoy_services s ON s.id = e.service_id
         WHERE e.id = ?`,
        [Number(request.params.id)],
      );

      if (!item) {
        await ensureExists("scan_events", request.params.id, "Попытка соединения");
      }

      const relatedAlerts = await all(
        `SELECT *
         FROM scan_alerts
         WHERE source_ip = ?
         ORDER BY updated_at DESC
         LIMIT 5`,
        [item.source_ip],
      );

      response.json({ item, relatedAlerts });
    }),
  );

  app.delete(
    "/api/attempts/:id",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists("scan_events", request.params.id, "Попытка соединения");
      await run("DELETE FROM scan_events WHERE id = ?", [before.id]);
      await audit(request.user, "scan_events", before.id, "DELETE", before, null);

      response.status(204).send();
    }),
  );
}
