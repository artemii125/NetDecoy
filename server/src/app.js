import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import { clientOrigins } from "./config.js";
import { errorHandler, HttpError, notFoundHandler } from "./http.js";
import { registerAuditRoutes } from "./routes/audit.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerDashboardRoutes } from "./routes/dashboard.js";
import { registerEventRoutes } from "./routes/events.js";
import { registerHealthRoutes } from "./routes/health.js";
import { registerIncidentRoutes } from "./routes/incidents.js";
import { registerPersonnelRoutes } from "./routes/personnel.js";
import { registerZoneRoutes } from "./routes/zones.js";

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

        return callback(
          new HttpError(403, "Источник запроса не разрешен CORS"),
        );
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
  registerEventRoutes(app);
  registerZoneRoutes(app);
  registerIncidentRoutes(app);
  registerPersonnelRoutes(app);
  registerAuditRoutes(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
