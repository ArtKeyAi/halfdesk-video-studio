// Packs the suite from what's committed, not from the folder as it is: a computer where Remotion was installed has files
// in suite/remotion/ (package.json, a lock, node_modules) that would make the app ask everyone to install dependencies.
// `npm run pack`. Refuses when suite/ has uncommitted changes, so the package is always a commit.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const root = join(import.meta.dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
if (git('status', '--porcelain', '--', 'suite').trim()) {
  console.error('suite/ has changes that are not committed. Commit them first.');
  process.exit(1);
}
const work = mkdtempSync(join(tmpdir(), 'studio-pack-'));
try {
  for (const file of git('ls-files', '-z', '--', 'suite').split('\0').filter(Boolean)) {
    mkdirSync(dirname(join(work, file)), { recursive: true });
    copyFileSync(join(root, file), join(work, file));
  }
  copyFileSync(join(root, 'package.json'), join(work, 'package.json'));
  const cli = join(root, 'node_modules', 'halfdesk', 'dist', 'cli.mjs');
  const packed = spawnSync(process.execPath, [cli, 'pack', join(work, 'suite'), '--json'], { cwd: work, encoding: 'utf8' });
  process.stdout.write(packed.stdout);
  if (packed.status !== 0) process.exit(packed.status ?? 1);
  const made = [work, join(work, 'suite')].flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith('.dsuite')).map((f) => join(dir, f)));
  for (const file of made) copyFileSync(file, join(root, file.split(/[\\/]/).pop()));
  console.log(`Packed ${made.map((f) => f.split(/[\\/]/).pop()).join(', ')} from ${git('rev-parse', '--short', 'HEAD').trim()}.`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
