#!/usr/bin/env node
// List the local Claude Code setup by name and shape only: skills, agents, commands, plugins,
// MCP servers, settings keys, CLAUDE.md files and (opt-in) auto memory. Never reads or prints a
// secret value: MCP env and headers are reduced to their key names.
// Usage: node inventory.mjs [--out inventory.json] [--memory] [--project <dir> ...]
// Each item gets a suggested destination (see classify()); the bridge-classifier agent refines it.
import { readdirSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, basename, relative } from 'node:path';
import { CLAUDE_DIR, HOME, splitFrontMatter, readJson, dirStats, AI_KEYS, walk } from './lib.mjs';
import { scanPaths } from './secret-scan.mjs';

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const projects = args.flatMap((a, i) => (args[i - 1] === '--project' ? [a] : []));
const withMemory = args.includes('--memory');
const inv = { generated: new Date().toISOString(), platform: process.platform, claudeDir: '~/.claude', items: [] };
const add = (item) => inv.items.push({ ...item, destination: classify(item) });

// Hints that a skill needs this machine (local apps, GPU, LAN, absolute Windows paths).
const LOCAL_HINT = /([A-Z]:\\|%LOCALAPPDATA%|\\\\Users\\|\.ps1\b|powershell|localhost:\d|127\.0\.0\.1|192\.168\.|blender|davinci|resolve|nvidia-smi|cuda|adb |comfyui|ollama)/i;

function classify(it) {
  switch (it.kind) {
    case 'skill':
      if (it.synced) return 'already-on-claude-ai';
      if (it.secretFindings) return 'keep-local';
      if (it.localHints >= 3) return 'keep-local';
      return it.bytes > 30_000_000 ? 'claude-ai-marketplace' : 'claude-ai-skill';
    case 'agent': case 'command': return 'repo-claude';
    case 'plugin': return it.hasTopLevelBin ? 'keep-local' : 'claude-ai-marketplace';
    case 'mcp': return it.transport === 'stdio' ? 'keep-local' : 'connector';
    case 'claude-md': return it.scope === 'user' ? 'environment-setup-script' : 'repo-claude';
    case 'settings': return 'ci-or-environment';
    case 'memory': return 'project-memory';
    default: return 'review';
  }
}

// Skills
const skillsDir = join(CLAUDE_DIR, 'skills');
if (existsSync(skillsDir)) {
  for (const e of readdirSync(skillsDir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const dir = join(skillsDir, e.name);
    if (e.name === 'synced') {
      for (const s of readdirSync(dir, { withFileTypes: true })) if (s.isDirectory()) add({ kind: 'skill', name: s.name, synced: true });
      continue;
    }
    const f = join(dir, 'SKILL.md');
    if (!existsSync(f)) continue;
    const text = readFileSync(f, 'utf8');
    const { fm } = splitFrontMatter(text);
    const st = dirStats(dir);
    add({
      kind: 'skill', name: fm?.name || e.name, folder: e.name,
      description: (fm?.description || '').slice(0, 200),
      extraKeys: fm ? Object.keys(fm).filter((k) => !AI_KEYS.includes(k)) : ['(no front matter)'],
      descAngleBrackets: /[<>]/.test(String(fm?.description || '')),
      files: st.files, bytes: st.bytes, hasBin: existsSync(join(dir, 'bin')),
      localHints: (text.match(new RegExp(LOCAL_HINT, 'gi')) || []).length,
      secretFindings: scanPaths([dir]).length,
    });
  }
}
// Agents and commands
for (const [kind, sub] of [['agent', 'agents'], ['command', 'commands']]) {
  const d = join(CLAUDE_DIR, sub);
  walk(d, (p) => { if (p.endsWith('.md')) add({ kind, name: relative(d, p).replace(/\\/g, '/').replace(/\.md$/, '') }); });
}
// Plugins
const ip = readJson(join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'));
for (const [id, entries] of Object.entries(ip?.plugins || {})) {
  const path = Array.isArray(entries) ? entries[0]?.installPath : entries?.installPath;
  add({ kind: 'plugin', name: id, synced: id.endsWith('@synced'), hasTopLevelBin: !!(path && existsSync(join(path, 'bin'))) });
}
// MCP servers: ~/.claude.json (user and per-project) — names, transport and key names only.
const cj = readJson(join(HOME, '.claude.json'));
const mcpOut = (name, cfg, scope) => add({
  kind: 'mcp', name, scope,
  transport: cfg.type || (cfg.url ? 'http' : 'stdio'),
  command: cfg.command ? basename(String(cfg.command)) : undefined,
  envKeys: Object.keys(cfg.env || {}), headerKeys: Object.keys(cfg.headers || {}),
});
for (const [n, c] of Object.entries(cj?.mcpServers || {})) mcpOut(n, c, 'user');
for (const [proj, pc] of Object.entries(cj?.projects || {})) for (const [n, c] of Object.entries(pc?.mcpServers || {})) mcpOut(n, c, 'project:' + basename(proj));
// Settings: which keys exist, hook events, counts. No values.
for (const f of ['settings.json', 'settings.local.json']) {
  const s = readJson(join(CLAUDE_DIR, f));
  if (!s) continue;
  add({ kind: 'settings', name: f, keys: Object.keys(s), hookEvents: Object.keys(s.hooks || {}), envKeys: Object.keys(s.env || {}),
    permissionRules: ['allow', 'deny', 'ask'].reduce((n, k) => n + (s.permissions?.[k]?.length || 0), 0) });
}
// CLAUDE.md
const userMd = join(CLAUDE_DIR, 'CLAUDE.md');
if (existsSync(userMd)) add({ kind: 'claude-md', name: '~/.claude/CLAUDE.md', scope: 'user', lines: readFileSync(userMd, 'utf8').split('\n').length });
for (const p of projects) for (const f of ['CLAUDE.md', join('.claude', 'CLAUDE.md')]) {
  const fp = join(p, f);
  if (existsSync(fp)) add({ kind: 'claude-md', name: `${basename(p)}/${f.replace(/\\/g, '/')}`, scope: 'project', lines: readFileSync(fp, 'utf8').split('\n').length });
}
// Auto memory (opt-in)
if (withMemory) {
  const pd = join(CLAUDE_DIR, 'projects');
  if (existsSync(pd)) for (const proj of readdirSync(pd)) {
    const md = join(pd, proj, 'memory');
    if (!existsSync(md)) continue;
    const st = dirStats(md);
    add({ kind: 'memory', name: proj, files: st.files, bytes: st.bytes });
  }
}
const counts = inv.items.reduce((m, it) => ((m[it.kind] = (m[it.kind] || 0) + 1), m), {});
const dests = inv.items.reduce((m, it) => ((m[it.destination] = (m[it.destination] || 0) + 1), m), {});
inv.summary = { counts, destinations: dests };
const out = opt('--out');
if (out) writeFileSync(out, JSON.stringify(inv, null, 2));
console.log(JSON.stringify(inv.summary, null, 2));
if (out) console.log(`wrote ${out}`);
