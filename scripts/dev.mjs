// Runs the server and the editor together, for `npm run dev`. Stop both with Ctrl C.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';

const [major, minor] = process.versions.node.split('.').map(Number), stopWith = (m) => { console.error(`\n${m}\n`); process.exit(1); };
if (major < 22 || (major === 22 && minor < 18)) stopWith(`Panelark needs Node.js 22.18 or newer. This is ${process.versions.node}. Get it from https://nodejs.org`);
if (!existsSync(new URL('../node_modules', import.meta.url))) stopWith('Run "npm install" first.');
const free = (port) => new Promise((ok) => { const s = createServer().once('error', () => ok(false)).once('listening', () => s.close(() => ok(true))).listen(port); });
for (const [port, what] of [[8080, 'server'], [5173, 'editor']]) if (!(await free(port))) stopWith(`Port ${port} is in use, and the ${what} needs it. Is Panelark already running in another terminal?`);

const win = process.platform === 'win32', run = (args) => spawn(win ? 'npm.cmd' : 'npm', args, { stdio: ['inherit', 'ignore', 'inherit'], shell: win }), all = [run(['run', 'dev', '-w', 'backend']), run(['run', 'dev', '-w', 'frontend'])];
const stop = (code = 0) => { all.forEach((p) => p.kill()); process.exit(code); };
process.on('SIGINT', () => stop()); process.on('SIGTERM', () => stop()); all.forEach((p) => p.on('exit', (c) => { if (c) stop(1); }));

const up = async (url) => { for (let i = 0; i < 120; i++) { try { if ((await fetch(url)).ok) return true; } catch { /* Not yet. */ } await new Promise((r) => setTimeout(r, 250)); } return false; };
if ((await Promise.all([up('http://localhost:8080/v1/info'), up('http://localhost:5173/')])).every(Boolean)) console.log('\n  Panelark is running\n\n  Open   http://localhost:5173\n  Stop   Ctrl C\n\n  Your work is saved in backend/data\n');
else { console.error('\nPanelark did not start. The message above says why.\n'); stop(1); }
