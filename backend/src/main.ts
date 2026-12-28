import { readConfig } from './config.ts';
import { openDb } from './db.ts';
import { createApp } from './server.ts';

const cfg = readConfig(), db = await openDb(cfg.databaseUrl, cfg.dataDir);
const server = createApp(cfg, db).listen(cfg.port, cfg.host, () => console.log(`Panelark server: http://localhost:${cfg.port}  (${cfg.databaseUrl ? 'PostgreSQL' : 'built-in database'})`));
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { server.close(); server.closeAllConnections(); db.close().finally(() => process.exit(0)); });
