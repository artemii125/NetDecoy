import jwt from "jsonwebtoken";
import { jwtExpiresIn, jwtSecret } from "../config.js";
import { one } from "../db.js";
import { asyncHandler, HttpError } from "../http.js";
import { publicUser } from "../utils/users.js";

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      username: user.username,
      role: user.role,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn },
  );
}

export const requireAuth = asyncHandler(async (request, _response, next) => {
  const header = request.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "Требуется авторизация"));
  }

  let payload;

  try {
    payload = jwt.verify(token, jwtSecret);
  } catch (_error) {
    return next(new HttpError(401, "Недействительный или просроченный токен"));
  }

  const user = await one("SELECT * FROM users WHERE id = ?", [Number(payload.sub)]);

  if (!user || user.is_active === false) {
    return next(new HttpError(401, "Пользователь не найден или отключен"));
  }

  request.user = publicUser(user);
  return next();
});

export function requireRole(...roles) {
  return (request, _response, next) => {
    if (!roles.includes(request.user.role)) {
      return next(new HttpError(403, "Недостаточно прав для выполнения операции"));
    }

    return next();
  };
}
