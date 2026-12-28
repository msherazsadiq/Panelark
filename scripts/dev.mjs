// Runs the server and the website together. Stop both with Ctrl C.
import { spawn } from 'node:child_process';
const run = (args) => spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { stdio: 'inherit', shell: process.platform === 'win32' });
const all = [run(['run', 'dev', '-w', 'backend']), run(['run', 'dev', '-w', 'frontend'])];
console.log('\nOpen http://localhost:5173\n');
const stop = () => { all.forEach((p) => p.kill()); process.exit(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop); all.forEach((p) => p.on('exit', (c) => { if (c) stop(); }));
