import { all, audit, one, paginate, run } from "../db.js";
import { asyncHandler, HttpError } from "../http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ensureExists } from "../utils/query.js";
import { publicUser } from "../utils/users.js";
import { userUpdateSchema } from "../validation.js";

export function registerUserRoutes(app) {
  app.get(
    "/api/users",
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (request, response) => {
      const { page, limit, offset } = paginate(request.query);
      const total = Number((await one("SELECT COUNT(*) AS count FROM users")).count);
      const rows = await all(
        `SELECT id, username, email, role, is_active, created_at, updated_at
         FROM users
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`,
        [limit, offset],
      );

      response.json({ items: rows, page, limit, total });
    }),
  );

  app.put(
    "/api/users/:id",
    requireAuth,
    requireRole("admin"),
    validate(userUpdateSchema),
    asyncHandler(async (request, response) => {
      const before = publicUser(await ensureExists("users", request.params.id, "Пользователь"));
      const activeAdmins = Number(
        (await one("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = TRUE")).count,
      );

      if (before.role === "admin" && before.is_active && request.body.is_active === false && activeAdmins <= 1) {
        throw new HttpError(400, "Нельзя отключить последнего активного администратора");
      }

      if (before.role === "admin" && request.body.role !== "admin" && activeAdmins <= 1) {
        throw new HttpError(400, "Нельзя снять роль с последнего активного администратора");
      }

      await run(
        "UPDATE users SET role = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [request.body.role, request.body.is_active, before.id],
      );
      const updated = publicUser(await ensureExists("users", before.id, "Пользователь"));
      await audit(request.user, "users", before.id, "UPDATE", before, updated);

      response.json({ item: updated });
    }),
  );
}
