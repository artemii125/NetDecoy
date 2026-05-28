import bcrypt from "bcryptjs";
import { audit, insert, one, run } from "../db.js";
import { asyncHandler, HttpError } from "../http.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validation.js";
import { publicUser } from "../utils/users.js";

export function registerAuthRoutes(app) {
  app.post(
    "/api/auth/register",
    validate(registerSchema),
    asyncHandler(async (request, response) => {
      const existing = await one(
        "SELECT id FROM users WHERE username = ? OR email = ?",
        [request.body.username, request.body.email],
      );

      if (existing) {
        throw new HttpError(
          409,
          "Пользователь с таким логином или email уже существует",
        );
      }

      const passwordHash = await bcrypt.hash(request.body.password, 10);
      const userId = await insert(
        `INSERT INTO users (username, email, password_hash, role)
         VALUES (?, ?, ?, 'operator')`,
        [request.body.username, request.body.email, passwordHash],
      );
      const user = publicUser(
        await one("SELECT * FROM users WHERE id = ?", [userId]),
      );
      const token = signToken(user);

      response.status(201).json({ token, user });
    }),
  );

  app.post(
    "/api/auth/login",
    validate(loginSchema),
    asyncHandler(async (request, response) => {
      const user = await one(
        "SELECT * FROM users WHERE username = ? OR email = ?",
        [request.body.identity, request.body.identity],
      );

      if (!user) {
        throw new HttpError(401, "Неверный логин или пароль");
      }

      const passwordMatches = await bcrypt.compare(
        request.body.password,
        user.password_hash,
      );

      if (!passwordMatches) {
        throw new HttpError(401, "Неверный логин или пароль");
      }

      await audit(publicUser(user), "users", user.id, "LOGIN", null, {
        username: user.username,
      });
      await run("UPDATE users SET created_at = created_at WHERE id = ?", [
        user.id,
      ]);

      response.json({ token: signToken(user), user: publicUser(user) });
    }),
  );

  app.get("/api/auth/me", requireAuth, (request, response) => {
    response.json({ user: request.user });
  });

  app.post("/api/auth/refresh", requireAuth, (request, response) => {
    response.json({ token: signToken(request.user), user: request.user });
  });
}
