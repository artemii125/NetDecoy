import { all, one, paginate } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { readJson } from "../utils/query.js";

export function registerAuditRoutes(app) {
  app.get(
    "/api/audit",
    requireAuth,
    requireRole("admin", "coordinator"),
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const total = Number((await one("SELECT COUNT(*) AS count FROM audit_logs")).count);
      const rows = await all(
        `SELECT a.*, u.username
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         ORDER BY a.created_at DESC
         LIMIT ? OFFSET ?`,
        [limit, offset],
      );

      response.json({
        items: rows.map((row) => ({
          ...row,
          before_state: readJson(row.before_state, null),
          after_state: readJson(row.after_state, null),
        })),
        page,
        limit,
        total,
      });
    }),
  );
}
