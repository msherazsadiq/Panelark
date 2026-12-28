// Copies the shared files to the mobile repo, and the demo app from there into this one.
// Usage: npm run sync:mobile -- ../../AndroidStudioProjects/Panelark
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), mobile = resolve(process.argv[2] ?? process.env.PANELARK_MOBILE ?? join(root, '../../AndroidStudioProjects/Panelark'));
if (!existsSync(join(mobile, 'settings.gradle.kts'))) { console.error(`No mobile project at ${mobile}. Pass its folder: npm run sync:mobile -- <folder>`); process.exit(1); }

cpSync(join(root, 'format/schema/Icons.kt'), join(mobile, 'sdk/src/commonMain/kotlin/com/panelark/ui/Icons.kt'));
cpSync(join(root, 'format/samples/shop'), join(mobile, 'sdk/samples/shop'), { recursive: true });
cpSync(join(root, 'format/samples/signed.json'), join(mobile, 'sdk/samples/signed.json'));

// The demo is every file git knows about, without the parts only library developers need.
const skip = /^(\.github|docs|sdk\/samples|scripts|sdk\/src\/(androidHostTest|iosTest|commonTest)|CLAUDE\.md|README\.md|CONTRIBUTING\.md|SECURITY\.md|RELEASING\.md|\.claude|\.editorconfig)/;
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: mobile, encoding: 'utf8' }).split('\n').filter((f) => f && !skip.test(f) && existsSync(join(mobile, f)));
const to = join(root, 'backend/templates/demo');
rmSync(to, { recursive: true, force: true });
for (const f of files) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(mobile, f), join(to, f)); }
writeFileSync(join(to, 'README.md'), readFileSync(join(root, 'scripts/demo-readme.md')));
console.log(`Copied ${files.length} files of the demo app.`);
