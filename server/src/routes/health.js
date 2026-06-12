export function registerHealthRoutes(app) {
  app.get("/api/health", (_request, response) => {
    response.json({
      ok: true,
      service: "net-decoy-api",
      timestamp: new Date().toISOString(),
    });
  });
}
