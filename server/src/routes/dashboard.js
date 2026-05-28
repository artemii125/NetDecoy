import { all, one } from "../db.js";
import { asyncHandler } from "../http.js";
import { requireAuth } from "../middleware/auth.js";

export function registerDashboardRoutes(app) {
  app.get(
    "/api/dashboard",
    requireAuth,
    asyncHandler(async (_request, response) => {
      const summary = {
        events: Number(
          (await one("SELECT COUNT(*) AS count FROM events")).count,
        ),
        activeEvents: Number(
          (
            await one(
              "SELECT COUNT(*) AS count FROM events WHERE status = 'active'",
            )
          ).count,
        ),
        criticalIncidents: Number(
          (
            await one(
              "SELECT COUNT(*) AS count FROM incidents WHERE severity = 'critical' AND status != 'resolved'",
            )
          ).count,
        ),
        openIncidents: Number(
          (
            await one(
              "SELECT COUNT(*) AS count FROM incidents WHERE status IN ('new', 'in_progress')",
            )
          ).count,
        ),
        personnelOnShift: Number(
          (
            await one(
              "SELECT COUNT(*) AS count FROM personnel WHERE status IN ('on_shift', 'standby')",
            )
          ).count,
        ),
      };

      const riskDistribution = await all(
        `SELECT risk_level, COUNT(*) AS count
       FROM events
       GROUP BY risk_level
       ORDER BY CASE risk_level WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END`,
      );

      const latestIncidents = await all(
        `SELECT i.*, e.title AS event_title, z.name AS zone_name
       FROM incidents i
       JOIN events e ON e.id = i.event_id
       LEFT JOIN security_zones z ON z.id = i.zone_id
       ORDER BY i.reported_at DESC
       LIMIT 5`,
      );

      response.json({ summary, riskDistribution, latestIncidents });
    }),
  );
}
