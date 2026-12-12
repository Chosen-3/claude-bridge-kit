#!/usr/bin/env node
// SessionStart hook: one quiet line when a local skill and its claude.ai synced copy differ.
// Off when the plugin option drift_nudge is false. Never blocks; always exits 0 within ~1 s.
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { CLAUDE_DIR } from './lib.mjs';

try {
  if (String(process.env.CLAUDE_PLUGIN_OPTION_DRIFT_NUDGE).toLowerCase() === 'false') process.exit(0);
  const skills = join(CLAUDE_DIR, 'skills'); const synced = join(skills, 'synced');
  if (!existsSync(synced)) process.exit(0);
  const hash = (p) => createHash('sha1').update(readFileSync(p)).digest('hex');
  const findSynced = (name) => {
    for (const d of readdirSync(synced, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const direct = join(synced, d.name, 'SKILL.md');
      if (d.name === name && existsSync(direct)) return direct;
      const nested = join(synced, d.name, name, 'SKILL.md');
      if (existsSync(nested)) return nested;
    }
    return null;
  };
  const differ = [];
  for (const d of readdirSync(skills, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === 'synced' || d.name.startsWith('.')) continue;
    const local = join(skills, d.name, 'SKILL.md');
    if (!existsSync(local)) continue;
    const s = findSynced(d.name);
    if (s && hash(s) !== hash(local)) differ.push(d.name);
  }
  if (differ.length) console.log(JSON.stringify({ systemMessage: `bridge-kit: ${differ.length} local skill(s) differ from their claude.ai synced copies (${differ.slice(0, 3).join(', ')}${differ.length > 3 ? ', …' : ''}). Run /bridge-kit:package-skill to re-upload.` }));
} catch { /* never break a session start */ }
process.exit(0);
