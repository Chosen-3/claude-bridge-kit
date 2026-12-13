// Shared helpers for bridge-kit scripts. Node 18+, no dependencies, Windows/macOS/Linux.
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, sep } from 'node:path';

export const HOME = homedir();
export const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || join(HOME, '.claude');
export const expandHome = (p) => (p && p.startsWith('~') ? join(HOME, p.slice(1)) : p);

// claude.ai accepts only these keys in an uploaded SKILL.md (2026-12).
export const AI_KEYS = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];

export function splitFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { fm: null, raw: '', body: text };
  return { fm: parseYamlish(m[1]), raw: m[1], body: text.slice(m[0].length) };
}

// Enough YAML for skill front matter: top-level scalars, folded/literal blocks, and nested maps kept as raw text.
export function parseYamlish(src) {
  const out = {}; const lines = src.split(/\r?\n/); let key = null; let block = null;
  for (const line of lines) {
    const top = line.match(/^([A-Za-z0-9_-]+):(?:\s(.*))?$/);
    if (top) {
      key = top[1]; const v = (top[2] ?? '').trim();
      if (/^[>|][-+]?$/.test(v)) { block = 'text'; out[key] = ''; }
      else if (v === '') { block = 'raw'; out[key] = ''; }
      else { block = null; out[key] = v.replace(/^(["'])(.*)\1$/, '$2'); }
    } else if (key && /^\s+\S/.test(line)) {
      out[key] += (out[key] ? (block === 'raw' ? '\n' : ' ') : '') + (block === 'raw' ? line : line.trim());
    }
  }
  return out;
}

// onError(dir, error), optional: called for a folder that can't be listed (locked, gone, no
// permission), and the walk goes on without it. Without onError a missing folder is skipped and any
// other error is thrown.
export function walk(dir, fn, skip = new Set(['node_modules', '.git', '.venv', '__pycache__', '.trash']), onError) {
  let entries;
  if (onError) {
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch (err) { onError(dir, err); return; }
  } else {
    if (!existsSync(dir)) return;
    entries = readdirSync(dir, { withFileTypes: true });
  }
  for (const e of entries) {
    if (skip.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, fn, skip, onError); else if (e.isFile()) fn(p);
  }
}

export function dirStats(dir) {
  let files = 0; let bytes = 0;
  walk(dir, (p) => { files++; bytes += statSync(p).size; });
  return { files, bytes };
}

export const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, '')); } catch { return null; } };

// Replace the user's home folder in text with ~ so no username ships.
export function scrubPaths(text) {
  const variants = new Set([HOME, HOME.split(sep).join('/'), HOME.split(sep).join('\\\\'), HOME.replace(/\\/g, '\\\\')]);
  let t = text;
  for (const v of variants) if (v && v.length > 3) t = t.split(v).join('~');
  return t.replace(/[A-Z]:[\\/]+Users[\\/]+[^\\/\s"'`]+/gi, '~');
}
