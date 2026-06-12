import { asyncHandler } from "../http.js";
import { listenerStatus, reloadListeners } from "../listener/manager.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function registerListenerRoutes(app) {
  app.get("/api/listener/status", requireAuth, (_request, response) => {
    response.json({ items: listenerStatus() });
  });

  app.post(
    "/api/listener/reload",
    requireAuth,
    requireRole("admin", "coordinator"),
    asyncHandler(async (request, response) => {
      const items = await reloadListeners(request.user);
      response.json({ items });
    }),
  );
}
