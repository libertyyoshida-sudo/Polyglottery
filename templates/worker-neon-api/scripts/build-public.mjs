// Copies the public frontend into ./public so the Worker serves it on the same origin as the API.
// Settings in frontend.json: repo (public git URL), build (npm script name or ""), dir (folder to publish).
// Uses ../<repo name> if it exists (local development), otherwise a shallow clone in ./frontend.
import { existsSync, rmSync, cpSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, basename, join } from 'node:path';

const cfg = JSON.parse(readFileSync('frontend.json', 'utf8'));
if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\.git$/.test(cfg.repo)) throw Error('frontend.json: repo must be https://github.com/<owner>/<repo>.git');
if (cfg.build && !/^[\w:-]+$/.test(cfg.build)) throw Error('frontend.json: build must be an npm script name');
if (!/^[\w./-]+$/.test(cfg.dir) || cfg.dir.includes('..')) throw Error('frontend.json: bad dir');

const name = basename(cfg.repo, '.git');
let src = resolve('..', name);
if (!existsSync(join(src, '.git'))) {
  src = resolve('frontend');
  if (existsSync(src)) execFileSync('git', ['-C', src, 'pull', '--ff-only'], { stdio: 'inherit' });
  else execFileSync('git', ['clone', '--depth', '1', cfg.repo, src], { stdio: 'inherit' });
}
if (cfg.build) execFileSync('npm', ['run', cfg.build], { cwd: src, stdio: 'inherit' });
const from = resolve(src, cfg.dir);
const skip = new Set(['.git', '.github', '.claude', 'node_modules', 'tests', 'docs', 'scripts', 'package.json', 'package-lock.json']);
rmSync(resolve('public'), { recursive: true, force: true });
cpSync(from, resolve('public'), { recursive: true, filter: (p) => p === from || !skip.has(basename(p)) });
console.log('public/ <- ' + from);
