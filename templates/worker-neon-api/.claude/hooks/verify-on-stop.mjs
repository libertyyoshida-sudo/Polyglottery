#!/usr/bin/env node
// Stop hook: run `npm test` before Claude Code finishes when files changed.
// On failure, exit 2 with only the failing lines (saves tokens). Runs at most once per stop.
import { execSync, spawnSync } from 'node:child_process';

let input = '';
for await (const chunk of process.stdin) input += chunk;
let payload = {};
try { payload = JSON.parse(input || '{}'); } catch { /* no input is fine */ }
if (payload.stop_hook_active) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!execSync('git status --porcelain', { cwd, encoding: 'utf8' }).trim()) process.exit(0);

const r = spawnSync('npm', ['test', '--silent'], { cwd, encoding: 'utf8' });
if (r.status === 0) process.exit(0);
const lines = `${r.stdout}\n${r.stderr}`.split('\n').filter((l) => /not ok|Error|expected|actual|# fail/.test(l)).slice(0, 40);
console.error(`npm test が失敗しています。失敗したテストだけを node --test tests/<name>.test.mjs で再実行して直してください:\n${lines.join('\n')}`);
process.exit(2);
