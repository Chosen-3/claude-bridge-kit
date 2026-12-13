#!/usr/bin/env node
// Scan files for credential-shaped strings. Prints path:line rule only, never the value.
// Usage: node secret-scan.mjs <file-or-dir> [...]  (exit 1 when anything is found or a file could not be read)
// Import scanText() to use it from other scripts.
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { walk } from './lib.mjs';
import { pathToFileURL, fileURLToPath } from 'node:url';

export const RULES = [
  ['anthropic-key', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['openai-key', /\bsk-(proj-)?[A-Za-z0-9]{32,}/],
  ['github-token', /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/],
  ['aws-access-key', /\bAKIA[0-9A-Z]{16}\b/],
  ['slack-token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['stripe-live-key', /\b(sk|rk)_live_[0-9A-Za-z]{20,}/],
  ['private-key', /-----BEGIN (RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/],
  ['supabase-secret', /\bsb_secret_[A-Za-z0-9_-]{10,}/],
  ['jwt', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['telegram-bot-token', /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/],
  ['bearer-literal', /\b[Bb]earer\s+[A-Za-z0-9._~+/-]{30,}=*/],
  ['assigned-secret', /\b(api[_-]?key|secret|token|password|passwd)\b["']?\s*[:=]\s*["'][^"'\s$<{]{16,}["']/i],
];

export function scanText(text) {
  const hits = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const [rule, re] of RULES) if (re.test(line)) hits.push({ line: i + 1, rule });
  });
  return hits;
}

const BINARY = /\.(png|jpe?g|gif|webp|ico|glb|gltf|bin|zip|gz|mp4|mov|webm|woff2?|ttf|otf|pdf|exe|dll|so|wasm)$/i;
// Read errors that mean the file can't be read right now: locked (a live browser profile, a database
// in use), gone since it was listed, or not ours to read.
const UNREADABLE = new Set(['EBUSY', 'EPERM', 'EACCES', 'ENOENT']);

// skipped: pass an array to collect files and folders that could not be read, as { path, code },
// instead of failing on the first one. An unscanned file is not a clean file, so callers must report
// them.
export function scanPaths(paths, skipped) {
  const found = [];
  const unread = (p, e) => {
    if (!skipped || !UNREADABLE.has(e.code)) throw e;
    skipped.push({ path: p, code: e.code });
  };
  const one = (p) => {
    let text;
    try {
      if (BINARY.test(p) || statSync(p).size > 5_000_000) return;
      text = readFileSync(p, 'utf8');
    } catch (e) { unread(p, e); return; }
    for (const h of scanText(text)) found.push({ path: p, ...h });
  };
  // A listed path can also vanish or lock between being listed and being checked here.
  for (const p of paths) {
    let isDir;
    try { isDir = statSync(p).isDirectory(); } catch (e) { unread(p, e); continue; }
    if (isDir) walk(p, one, undefined, unread); else one(p);
  }
  return found;
}

// The folder git is started from. On Windows a bare 'git' is looked up in the start folder before
// PATH, so start it from this script's own folder, never from a repo being scanned.
const HERE = dirname(fileURLToPath(import.meta.url));

// Variables that point git at another repo or index than the folder it is given. Inherited from a
// git hook or a wrapper, they would make it list another repo's files, and the scan would come back
// falsely clean.
const GIT_LOCATION = new Set(['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY', 'GIT_NAMESPACE']);

// Files git would publish: tracked plus untracked-but-not-ignored. Null when dir is not a git work tree.
// The repo being scanned may not be the user's own: core.fsmonitor in its .git/config names a program
// that git runs while listing files, so it is switched off here.
export function gitFiles(dir) {
  try {
    const out = execFileSync('git', ['-c', 'core.fsmonitor=false', '-C', resolve(dir), 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      { cwd: HERE, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !GIT_LOCATION.has(k.toUpperCase()))),
        encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\0').filter(Boolean).map((f) => join(dir, f));
  } catch { return null; }
}

// Scan a repo the way it would leave the machine: in a git work tree, only files git would publish
// (ignored .env files, browser profiles and caches stay out); elsewhere the whole folder.
// skipped works as in scanPaths.
export function scanRepo(dir, skipped) {
  const files = gitFiles(dir);
  if (!files) return scanPaths([dir], skipped);
  // A tracked file deleted from the work tree has nothing left to scan. Any other stat error goes on
  // to scanPaths, which reports the file as not scanned.
  const isFile = (f) => { try { return statSync(f).isFile(); } catch (e) { if (e.code === 'ENOENT') return false; return true; } };
  return scanPaths(files.filter(isFile), skipped);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = process.argv.slice(2);
  if (!paths.length) { console.error('usage: secret-scan.mjs <path> [...]'); process.exit(2); }
  const skipped = [];
  const found = scanPaths(paths, skipped);
  for (const f of found) console.log(`${f.path}:${f.line} ${f.rule}`);
  for (const s of skipped) console.log(`${s.path}: not scanned (${s.code})`);
  console.log(`${found.length} finding(s)`);
  if (skipped.length) console.log(`${skipped.length} file(s) could not be read, so the scan is incomplete`);
  process.exit(found.length || skipped.length ? 1 : 0);
}
