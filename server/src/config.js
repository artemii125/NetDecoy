export const port = Number(process.env.SERVER_PORT || 5000);
export const host = process.env.SERVER_HOST || "0.0.0.0";
export const jwtSecret = process.env.JWT_SECRET || "dev-secret-change-me";
export const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "7d";
export const listenerHost = process.env.LISTENER_HOST || "0.0.0.0";
export const listenerEnabled = (process.env.LISTENER_ENABLED || "true") !== "false";

export const clientOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
