import 'dotenv/config';
import { createApp } from './app.js';
import { host, port } from './config.js';
import { initDatabase } from './db.js';

await initDatabase();

const app = createApp();

app.listen(port, host, () => {
  console.log(`API running on http://${host}:${port}`);
});
