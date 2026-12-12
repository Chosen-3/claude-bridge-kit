#!/usr/bin/env node
// Rewrite a SKILL.md so claude.ai's skill upload accepts it: keep name, description, license,
// compatibility, metadata and allowed-tools; move every other top-level key under metadata.
// Usage: node sanitize-frontmatter.mjs <SKILL.md> [--write]   (prints the result without --write)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { AI_KEYS } from './lib.mjs';

export function sanitize(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!m) throw new Error('no front matter');
  const lines = m[1].split(/\r?\n/);
  const blocks = []; // [key, [lines]]
  for (const line of lines) {
    const k = line.match(/^([A-Za-z0-9_-]+):/);
    if (k) blocks.push([k[1], [line]]); else if (blocks.length) blocks[blocks.length - 1][1].push(line);
  }
  const keep = blocks.filter(([k]) => AI_KEYS.includes(k) && k !== 'metadata');
  const meta = blocks.find(([k]) => k === 'metadata');
  const moved = blocks.filter(([k]) => !AI_KEYS.includes(k));
  const metaLines = meta ? [...meta[1]] : [];
  if (moved.length) {
    if (!metaLines.length) metaLines.push('metadata:');
    else if (/^metadata:\s*\S/.test(metaLines[0])) throw new Error('inline metadata value; edit by hand');
    for (const [, ls] of moved) for (const l of ls) metaLines.push('  ' + l);
  }
  const fm = [...keep.flatMap(([, ls]) => ls), ...metaLines].join('\n');
  return { text: `---\n${fm}\n---\n` + text.slice(m[0].length), moved: moved.map(([k]) => k) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, flag] = process.argv.slice(2);
  if (!file) { console.error('usage: sanitize-frontmatter.mjs <SKILL.md> [--write]'); process.exit(2); }
  const { text, moved } = sanitize(readFileSync(file, 'utf8'));
  if (flag === '--write') { writeFileSync(file, text); console.log(`moved under metadata: ${moved.join(', ') || 'nothing'}`); }
  else process.stdout.write(text);
}
