import 'dotenv/config';
import { createApp } from './app.js';
import { host, port } from './config.js';
import { initDatabase } from './db.js';
import { startListenerManager, stopListenerManager } from './listener/manager.js';

await initDatabase();
await startListenerManager();

const app = createApp();

const server = app.listen(port, host, () => {
  console.log(`API running on http://${host}:${port}`);
});

async function shutdown() {
  await stopListenerManager();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
