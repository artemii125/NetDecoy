import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import { clientOrigins } from "./config.js";
import { errorHandler, HttpError, notFoundHandler } from "./http.js";
import { registerAuditRoutes } from "./routes/audit.js";
import { registerAlertRoutes } from "./routes/alerts.js";
import { registerAttemptRoutes } from "./routes/attempts.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerDashboardRoutes } from "./routes/dashboard.js";
import { registerHealthRoutes } from "./routes/health.js";
import { registerListenerRoutes } from "./routes/listener.js";
import { registerRuleRoutes } from "./routes/rules.js";
import { registerServiceRoutes } from "./routes/services.js";
import { registerUserRoutes } from "./routes/users.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || clientOrigins.includes(origin)) {
          return callback(null, true);
        }

        return callback(new HttpError(403, "Источник запроса не разрешен CORS"));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));
  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: "Слишком много запросов. Попробуйте позже." },
    }),
  );

  registerHealthRoutes(app);
  registerAuthRoutes(app);
  registerDashboardRoutes(app);
  registerServiceRoutes(app);
  registerAttemptRoutes(app);
  registerAlertRoutes(app);
  registerRuleRoutes(app);
  registerUserRoutes(app);
  registerListenerRoutes(app);
  registerAuditRoutes(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
