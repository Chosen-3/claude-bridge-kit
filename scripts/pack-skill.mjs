#!/usr/bin/env node
// Package one local skill folder as a claude.ai-ready zip (folder at the top level of the zip).
// Steps: copy to a staging folder → move non-upload front-matter keys under metadata → replace the
// home path with ~ in text files → secret scan (any hit: no zip, listed by path:line only) → zip.
// Usage: node pack-skill.mjs <skill-dir> <out-dir> [--keep-staging]
import { mkdirSync, readFileSync, writeFileSync, rmSync, cpSync, existsSync, statSync, mkdtempSync } from 'node:fs';
import { join, basename, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { sanitize } from './sanitize-frontmatter.mjs';
import { scrubPaths, walk, expandHome } from './lib.mjs';
import { scanPaths } from './secret-scan.mjs';
import { writeZip } from './zip.mjs';

const TEXT = /\.(md|txt|json|ya?ml|toml|js|mjs|cjs|ts|py|sh|ps1|html|css|svg|csv)$/i;
const SKIP = new Set(['node_modules', '.git', '.venv', '__pycache__', '.DS_Store', 'Thumbs.db']);

export function packSkill(src, outDir, { keepStaging = false } = {}) {
  src = expandHome(src); outDir = expandHome(outDir);
  if (!existsSync(join(src, 'SKILL.md'))) throw new Error(`${src} has no SKILL.md`);
  const name = basename(src);
  const stage = join(mkdtempSync(join(tmpdir(), 'bridge-')), name);
  cpSync(src, stage, { recursive: true, filter: (p) => !SKIP.has(basename(p)) });
  const skillMd = join(stage, 'SKILL.md');
  const { text, moved } = sanitize(readFileSync(skillMd, 'utf8'));
  writeFileSync(skillMd, text);
  // claude.ai reads < or > in a description as an XML tag and rejects the upload.
  const fm = (text.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || '';
  const desc = (fm.match(/^description:([\s\S]*?)(?=^[A-Za-z0-9_-]+:|(?![\s\S]))/m) || [])[1] || '';
  if (/[<>]/.test(desc)) throw new Error(`${src}: description has < or >; claude.ai rejects it, reword it first`);
  let scrubbed = 0;
  walk(stage, (p) => {
    if (!TEXT.test(p)) return;
    const before = readFileSync(p, 'utf8'); const after = scrubPaths(before);
    if (after !== before) { writeFileSync(p, after); scrubbed++; }
  });
  const secrets = scanPaths([stage]).map((f) => ({ ...f, path: relative(stage, f.path) }));
  const result = { name, moved, scrubbedFiles: scrubbed, secrets, zip: null, bytes: 0, files: 0 };
  if (!secrets.length) {
    const entries = [];
    walk(stage, (p) => entries.push({ name: `${name}/${relative(stage, p).replace(/\\/g, '/')}`, data: readFileSync(p) }));
    mkdirSync(outDir, { recursive: true });
    result.zip = join(outDir, `${name}.zip`);
    writeZip(result.zip, entries);
    result.files = entries.length; result.bytes = statSync(result.zip).size;
  }
  if (!keepStaging) rmSync(join(stage, '..'), { recursive: true, force: true }); else result.staging = stage;
  return result;
}

if (process.argv[1] && import.meta.url.endsWith(basename(process.argv[1]))) {
  const [src, out] = process.argv.slice(2);
  if (!src || !out) { console.error('usage: pack-skill.mjs <skill-dir> <out-dir> [--keep-staging]'); process.exit(2); }
  const r = packSkill(src, out, { keepStaging: process.argv.includes('--keep-staging') });
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.secrets.length ? 1 : 0);
}
