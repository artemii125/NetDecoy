import { all, one } from "../db.js";
import { asyncHandler } from "../http.js";
import { listenerStatus } from "../listener/manager.js";
import { requireAuth } from "../middleware/auth.js";
import { readJson } from "../utils/query.js";

export function registerDashboardRoutes(app) {
  app.get(
    "/api/dashboard",
    requireAuth,
    asyncHandler(async (_request, response) => {
      const [
        totalServices,
        activeServices,
        events24h,
        uniqueSources24h,
        openAlerts,
        criticalAlerts,
      ] = await Promise.all([
        one("SELECT COUNT(*) AS count FROM decoy_services"),
        one("SELECT COUNT(*) AS count FROM decoy_services WHERE enabled = TRUE"),
        one("SELECT COUNT(*) AS count FROM scan_events WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours'"),
        one("SELECT COUNT(DISTINCT source_ip) AS count FROM scan_events WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours'"),
        one("SELECT COUNT(*) AS count FROM scan_alerts WHERE status = 'open'"),
        one("SELECT COUNT(*) AS count FROM scan_alerts WHERE status = 'open' AND severity IN ('critical', 'high')"),
      ]);

      const topPorts = await all(
        `SELECT destination_port, service_type, COUNT(*)::int AS count
         FROM scan_events
         WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours'
         GROUP BY destination_port, service_type
         ORDER BY count DESC, destination_port ASC
         LIMIT 8`,
      );
      const topSources = await all(
        `SELECT source_ip, COUNT(*)::int AS attempts, COUNT(DISTINCT destination_port)::int AS ports
         FROM scan_events
         WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours'
         GROUP BY source_ip
         ORDER BY attempts DESC, ports DESC
         LIMIT 8`,
      );
      const recentEvents = await all(
        `SELECT e.*, s.name AS service_name
         FROM scan_events e
         LEFT JOIN decoy_services s ON s.id = e.service_id
         ORDER BY e.created_at DESC
         LIMIT 8`,
      );
      const recentAlerts = await all(
        `SELECT a.*, r.name AS rule_name
         FROM scan_alerts a
         LEFT JOIN detection_rules r ON r.id = a.rule_id
         ORDER BY CASE a.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                  a.updated_at DESC
         LIMIT 6`,
      );

      response.json({
        metrics: {
          total_services: Number(totalServices.count),
          active_services: Number(activeServices.count),
          events_24h: Number(events24h.count),
          unique_sources_24h: Number(uniqueSources24h.count),
          open_alerts: Number(openAlerts.count),
          high_priority_alerts: Number(criticalAlerts.count),
        },
        topPorts,
        topSources,
        recentEvents,
        recentAlerts: recentAlerts.map((alert) => ({
          ...alert,
          matched_ports: readJson(alert.matched_ports, []),
        })),
        listener: listenerStatus(),
      });
    }),
  );
}
