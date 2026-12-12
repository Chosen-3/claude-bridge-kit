#!/usr/bin/env node
// Scan files for credential-shaped strings. Prints path:line rule only, never the value.
// Usage: node secret-scan.mjs <file-or-dir> [...]  (exit 1 when anything is found)
// Import scanText() to use it from other scripts.
import { readFileSync, statSync } from 'node:fs';
import { walk } from './lib.mjs';
import { pathToFileURL } from 'node:url';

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
export function scanPaths(paths) {
  const found = [];
  const one = (p) => {
    if (BINARY.test(p) || statSync(p).size > 5_000_000) return;
    for (const h of scanText(readFileSync(p, 'utf8'))) found.push({ path: p, ...h });
  };
  for (const p of paths) statSync(p).isDirectory() ? walk(p, one) : one(p);
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = process.argv.slice(2);
  if (!paths.length) { console.error('usage: secret-scan.mjs <path> [...]'); process.exit(2); }
  const found = scanPaths(paths);
  for (const f of found) console.log(`${f.path}:${f.line} ${f.rule}`);
  console.log(`${found.length} finding(s)`);
  process.exit(found.length ? 1 : 0);
}
