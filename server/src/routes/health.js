export function registerHealthRoutes(app) {
  app.get("/api/health", (_request, response) => {
    response.json({
      ok: true,
      service: "mass-event-security-api",
      timestamp: new Date().toISOString(),
    });
  });
}
