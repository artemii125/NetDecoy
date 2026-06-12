import { all, audit, insert, one, paginate, run } from "../db.js";
import { asyncHandler, HttpError } from "../http.js";
import { reloadListeners } from "../listener/manager.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { buildServiceWhere, ensureExists } from "../utils/query.js";
import { serviceSchema } from "../validation.js";

export function registerServiceRoutes(app) {
  app.get(
    "/api/services",
    requireAuth,
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const filter = buildServiceWhere(request.query);
      const total = Number(
        (await one(`SELECT COUNT(*) AS count FROM decoy_services s ${filter.clause}`, filter.params)).count,
      );
      const items = await all(
        `SELECT s.*, u.username AS created_by_name
         FROM decoy_services s
         LEFT JOIN users u ON u.id = s.created_by
         ${filter.clause}
         ORDER BY s.enabled DESC, s.listen_port ASC
         LIMIT ? OFFSET ?`,
        [...filter.params, limit, offset],
      );

      response.json({ items, page, limit, total });
    }),
  );

  app.get(
    "/api/services/:id",
    requireAuth,
    asyncHandler(async (request, response) => {
      const service = await ensureExists("decoy_services", request.params.id, "Приманка");
      const recentEvents = await all(
        `SELECT * FROM scan_events
         WHERE service_id = ?
         ORDER BY created_at DESC
         LIMIT 12`,
        [service.id],
      );

      response.json({ item: service, recentEvents });
    }),
  );

  app.post(
    "/api/services",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(serviceSchema),
    asyncHandler(async (request, response) => {
      const exists = await one("SELECT id FROM decoy_services WHERE listen_port = ?", [
        request.body.listen_port,
      ]);

      if (exists) {
        throw new HttpError(409, "Этот порт уже используется другой приманкой");
      }

      const id = await insert(
        `INSERT INTO decoy_services
         (name, service_type, protocol, listen_port, enabled, risk_level, banner,
          response_delay_ms, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          request.body.name,
          request.body.service_type,
          request.body.protocol,
          request.body.listen_port,
          request.body.enabled,
          request.body.risk_level,
          request.body.banner,
          request.body.response_delay_ms,
          request.body.notes,
          request.user.id,
        ],
      );
      const created = await ensureExists("decoy_services", id, "Приманка");
      await audit(request.user, "decoy_services", id, "INSERT", null, created);
      await reloadListeners(request.user);

      response.status(201).json({ item: created });
    }),
  );

  app.put(
    "/api/services/:id",
    requireAuth,
    requireRole("admin", "coordinator"),
    validate(serviceSchema),
    asyncHandler(async (request, response) => {
      const before = await ensureExists("decoy_services", request.params.id, "Приманка");
      const portOwner = await one(
        "SELECT id FROM decoy_services WHERE listen_port = ? AND id != ?",
        [request.body.listen_port, before.id],
      );

      if (portOwner) {
        throw new HttpError(409, "Этот порт уже используется другой приманкой");
      }

      await run(
        `UPDATE decoy_services
         SET name = ?, service_type = ?, protocol = ?, listen_port = ?, enabled = ?,
             risk_level = ?, banner = ?, response_delay_ms = ?, notes = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          request.body.name,
          request.body.service_type,
          request.body.protocol,
          request.body.listen_port,
          request.body.enabled,
          request.body.risk_level,
          request.body.banner,
          request.body.response_delay_ms,
          request.body.notes,
          before.id,
        ],
      );
      const updated = await ensureExists("decoy_services", before.id, "Приманка");
      await audit(request.user, "decoy_services", before.id, "UPDATE", before, updated);
      await reloadListeners(request.user);

      response.json({ item: updated });
    }),
  );

  app.delete(
    "/api/services/:id",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const before = await ensureExists("decoy_services", request.params.id, "Приманка");
      await run("DELETE FROM decoy_services WHERE id = ?", [before.id]);
      await audit(request.user, "decoy_services", before.id, "DELETE", before, null);
      await reloadListeners(request.user);

      response.status(204).send();
    }),
  );
}
