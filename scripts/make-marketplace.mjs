#!/usr/bin/env node
// Turn a folder of skills (for example a git repo of ~/.claude/skills) into a plugin marketplace
// without copying anything: each plugin is `source: "./"` plus a list of skill folders.
// Usage: node make-marketplace.mjs <skills-repo> <groups.json> [--name my-skills] [--owner "Name"] [--write]
// groups.json: { "plugin-name": { "description": "...", "skills": ["folder-a", "folder-b"] }, ... }
// Without --write it prints the marketplace.json it would write. --claude-ai fails on skills that
// claude.ai would refuse (other front-matter keys, < or > in a description).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expandHome, splitFrontMatter, AI_KEYS } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [repoArg, groupsArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!repoArg || !groupsArg) { console.error('usage: make-marketplace.mjs <skills-repo> <groups.json> [--name n] [--owner o] [--claude-ai] [--write]'); process.exit(2); }
const repo = expandHome(repoArg);
const groups = JSON.parse(readFileSync(groupsArg, 'utf8'));
const errors = []; const claudeAi = []; const seen = new Map();
const plugins = Object.entries(groups).map(([name, g]) => {
  for (const s of g.skills) {
    const f = join(repo, s, 'SKILL.md');
    if (!existsSync(f)) errors.push(`${name}: ${s}/SKILL.md missing`);
    else {
      const fm = splitFrontMatter(readFileSync(f, 'utf8')).fm;
      if (!fm?.description) errors.push(`${s}: no description`);
      // claude.ai fails the whole plugin on one skill with an unknown key or < > in its description.
      for (const k of Object.keys(fm || {}).filter((k) => !AI_KEYS.includes(k))) claudeAi.push(`${s}: front-matter key "${k}"`);
      if (/[<>]/.test(String(fm?.description || ''))) claudeAi.push(`${s}: < or > in description`);
    }
    if (seen.has(s)) errors.push(`${s} is in ${seen.get(s)} and ${name}`); else seen.set(s, name);
  }
  return { name, source: './', strict: false, version: g.version || '0.1.0', description: g.description || '', skills: g.skills.map((s) => `./${s}`) };
});
if (existsSync(join(repo, 'bin'))) errors.push('repo root has bin/: claude.ai will refuse every plugin in it');
const m = { name: opt('--name', 'my-skills'), description: 'Skill bundles listed in place from this folder.', owner: { name: opt('--owner', 'me') }, plugins };
// Fine in Claude Code; claude.ai rejects the plugin. --claude-ai makes these errors.
for (const c of claudeAi) {
  if (args.includes('--claude-ai')) errors.push(`${c} (claude.ai refuses it)`);
  else console.error('WARN (claude.ai would refuse)', c);
}
for (const e of errors) console.error('ERROR', e);
if (errors.length) process.exit(1);
if (args.includes('--write')) {
  mkdirSync(join(repo, '.claude-plugin'), { recursive: true });
  writeFileSync(join(repo, '.claude-plugin', 'marketplace.json'), JSON.stringify(m, null, 2) + '\n');
  console.log(`wrote ${join(repo, '.claude-plugin', 'marketplace.json')} (${seen.size} skills, ${plugins.length} plugins). Next: claude plugin validate ${repoArg}`);
} else console.log(JSON.stringify(m, null, 2));
