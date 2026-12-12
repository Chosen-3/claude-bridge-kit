#!/usr/bin/env node
// Setup advisor. Reads an inventory (from inventory.mjs) and the repos you name, then writes a
// plain-language report and ready-to-review drafts for a claude.ai Project: project instructions,
// a memory layout, scheduled tasks with least-privilege tool lines and shared guardrails, skill
// bundles, cloud-or-local routing, and the gaps it found. Writes only inside --out. Reads names and
// shapes, never secret values. Every draft is secret-scanned before the run ends.
// Usage: node advise.mjs --inventory inventory.json --out <kit> [--repo <dir> ...] [--project-name "My work"]
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { readJson, walk, scrubPaths, CLAUDE_DIR } from './lib.mjs';
import { scanPaths, scanRepo } from './secret-scan.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const repos = args.flatMap((a, i) => (args[i - 1] === '--repo' ? [a] : []));
const out = opt('--out');
const invPath = opt('--inventory');
if (!out || !invPath) { console.error('usage: advise.mjs --inventory inventory.json --out <kit> [--repo <dir> ...] [--project-name name]'); process.exit(2); }
const inv = readJson(invPath);
if (!inv) { console.error(`cannot read ${invPath}`); process.exit(2); }
const items = inv.items || [];
const of = (kind) => items.filter((i) => i.kind === kind);
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const platform = inv.platform || process.platform;
const shell = platform === 'win32' ? 'Windows, PowerShell' : platform === 'darwin' ? 'macOS, zsh' : 'Linux, bash';

// ---------- Repo signals (names and shapes only) ----------
const LOCKFILES = ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lockb', 'requirements.txt', 'poetry.lock', 'uv.lock', 'Cargo.lock', 'go.sum', 'Gemfile.lock', 'composer.lock'];
const DEPLOY = ['netlify.toml', 'vercel.json', 'wrangler.toml', 'fly.toml', 'render.yaml', 'Dockerfile', 'app.yaml', 'firebase.json'];
function remoteOf(dir) {
  const cfg = join(dir, '.git', 'config');
  if (!existsSync(cfg)) return null;
  const m = readFileSync(cfg, 'utf8').match(/\[remote "origin"\][^[]*?url\s*=\s*(\S+)/);
  if (!m) return null;
  // Keep host/owner/repo only; drop any user:token@ part.
  const u = m[1].replace(/^[a-z+]+:\/\/[^@/]*@/i, 'https://').replace(/^git@([^:]+):/, 'https://$1/').replace(/\.git$/, '');
  const r = u.match(/^https?:\/\/([^/]+)\/([^/]+)\/([^/]+)/);
  return r ? { host: r[1], slug: `${r[2]}/${r[3]}` } : null;
}
// True when a .gitignore line covers the file: the exact name, .env*, .env.*, *.env or *.
function ignored(file, gi) {
  const lines = gi.split(/\r?\n/).map((l) => l.trim().replace(/^\//, '')).filter((l) => l && !l.startsWith('#'));
  return lines.some((l) => {
    const re = new RegExp('^' + l.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    return re.test(file);
  });
}
function repoSignals(dir) {
  const has = (p) => existsSync(join(dir, p));
  const pkg = readJson(join(dir, 'package.json')) || {};
  const deps = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
  const anyDep = (re) => deps.some((d) => re.test(d));
  const reqs = has('requirements.txt') ? readFileSync(join(dir, 'requirements.txt'), 'utf8') : '';
  const wf = has('.github/workflows') ? readdirSync(join(dir, '.github/workflows')).filter((f) => /\.ya?ml$/.test(f)) : [];
  const dc = join(dir, '.claude');
  const count = (sub, test) => { let n = 0; if (existsSync(join(dc, sub))) walk(join(dc, sub), (p) => { if (test(p)) n++; }); return n; };
  const settings = readJson(join(dc, 'settings.json')) || {};
  const gi = has('.gitignore') ? readFileSync(join(dir, '.gitignore'), 'utf8') : '';
  const envFiles = readdirSync(dir).filter((f) => /^\.env(\..+)?$/.test(f) && !/\.(example|sample|template)$/.test(f));
  const unread = [];
  const secretHits = scanRepo(dir, unread).filter((h) => !/[\\/](test|tests|fixtures?|__tests__)[\\/]/.test(h.path));
  return {
    name: basename(dir), remote: remoteOf(dir),
    claudeMd: has('CLAUDE.md') || has('.claude/CLAUDE.md'),
    repoSkills: count('skills', (p) => basename(p) === 'SKILL.md'),
    repoAgents: count('agents', (p) => p.endsWith('.md')),
    repoCommands: count('commands', (p) => p.endsWith('.md')),
    repoHooks: Object.keys(settings.hooks || {}),
    mcpJson: has('.mcp.json'),
    lockfiles: LOCKFILES.filter(has),
    deploy: DEPLOY.filter(has),
    workflows: wf.length,
    tests: !!(pkg.scripts?.test && !/no test specified/.test(pkg.scripts.test)) || ['test', 'tests', '__tests__', 'spec'].some(has),
    sentry: anyDep(/^@sentry\//) || /sentry-sdk/.test(reqs),
    supabase: anyDep(/^@supabase\//) || /supabase/.test(reqs),
    web: anyDep(/^(next|vite|astro|@sveltejs\/kit|nuxt|react|vue|svelte)$/) || has('index.html'),
    siteHint: has('CNAME') ? readFileSync(join(dir, 'CNAME'), 'utf8').trim().split(/\s/)[0] : (pkg.homepage || null),
    envNotIgnored: envFiles.filter((f) => !ignored(f, gi)),
    secretFindings: secretHits.map((h) => `${h.path.slice(dir.length + 1).replace(/\\/g, '/')}:${h.line} ${h.rule}`),
    notScanned: unread.map((u) => `${u.path.slice(dir.length + 1).replace(/\\/g, '/')} (${u.code})`),
  };
}
const repoInfo = repos.filter((r) => existsSync(r)).map(repoSignals);

// ---------- Gaps ----------
const gaps = [];
const gap = (severity, what, fix) => gaps.push({ severity, what, fix });
for (const s of of('skill').filter((s) => !s.synced)) {
  if (s.secretFindings) gap('high', `Skill "${s.name}" contains something shaped like a secret (${s.secretFindings} hit(s)).`, `Run scripts/secret-scan.mjs on that skill folder to see where, move the value to an environment variable, then rotate it.`);
  const bad = (s.extraKeys || []).filter((k) => k !== '(no front matter)');
  if (bad.length) gap('medium', `Skill "${s.name}" uses front-matter keys claude.ai refuses: ${bad.join(', ')}.`, 'package-skill moves them under metadata in the zip. In a marketplace, edit the file or leave the skill out: one bad skill fails the whole plugin.');
  if ((s.extraKeys || []).includes('(no front matter)')) gap('medium', `Skill "${s.name}" has no front matter (name and description).`, 'Add a --- block with name and description, or it never triggers.');
  if (s.descAngleBrackets) gap('medium', `Skill "${s.name}" has < or > in its description.`, 'claude.ai reads it as an XML tag and rejects the skill. Reword it (write "the Canvas component", not "<Canvas>").');
}
for (const p of of('plugin').filter((p) => p.hasTopLevelBin)) gap('low', `Plugin "${p.name}" has a top-level bin/ folder.`, 'claude.ai will not install it. Keep it in Claude Code, or move its scripts to scripts/.');
const mcpNames = of('mcp').map((m) => m.name);
const lower = new Map();
for (const n of mcpNames) { const k = n.toLowerCase(); if (lower.has(k) && lower.get(k) !== n) gap('medium', `MCP servers "${lower.get(k)}" and "${n}" differ only in letter case.`, 'Keep one. Tools such as PowerShell ConvertFrom-Json fail on keys that differ only in case.'); lower.set(k, n); }
for (const st of of('settings')) {
  if (st.hookEvents?.length) gap('info', `${st.name} has hooks (${st.hookEvents.join(', ')}).`, 'Hooks do not run in cloud project threads. Turn the ones that guard something into CI checks.');
  if (st.envKeys?.length) gap('info', `${st.name} sets environment variables: ${st.envKeys.join(', ')}.`, 'For cloud threads, add them as environment variables in the cloud environment. Type values there only.');
}
for (const r of repoInfo) {
  if (r.secretFindings.length) gap('high', `Repo ${r.name}: ${r.secretFindings.length} secret-shaped string(s): ${r.secretFindings.slice(0, 5).join('; ')}${r.secretFindings.length > 5 ? ' ...' : ''}`, 'Move each value to an environment variable and rotate it. A secret in git history stays there until the history is rewritten.');
  if (r.notScanned.length) gap('medium', `Repo ${r.name}: the secret scan could not read ${r.notScanned.length} file(s): ${r.notScanned.slice(0, 5).join('; ')}${r.notScanned.length > 5 ? ' ...' : ''}`, 'Close the program holding them (a browser or a database), then run advise again. If they should never be published, add them to .gitignore.');
  if (r.envNotIgnored.length) gap('high', `Repo ${r.name}: ${r.envNotIgnored.join(', ')} exists and .gitignore does not cover it.`, 'Add .env* to .gitignore before the next commit.');
  if (!r.claudeMd) gap('medium', `Repo ${r.name} has no CLAUDE.md.`, 'Run /init in it. Cloud threads read CLAUDE.md as the runbook for the repo.');
  if (!r.workflows) gap('low', `Repo ${r.name} has no CI workflows.`, 'Without CI nothing checks a cloud thread\'s PR. Add a workflow that runs the tests.');
  if (!r.tests) gap('low', `Repo ${r.name} has no tests that a thread could run.`, 'Give threads one command that proves a change (tests, a build, or a screenshot check).');
  if (r.repoHooks.length) gap('info', `Repo ${r.name} has .claude hooks (${r.repoHooks.join(', ')}).`, 'They run in Claude Code on your computer, not in cloud project threads. Mirror the important ones in CI.');
  if (r.mcpJson) gap('info', `Repo ${r.name} has .mcp.json.`, 'Project threads ignore it. Add remote servers as claude.ai connectors instead.');
}

// ---------- Routing ----------
const localMcp = of('mcp').filter((m) => m.destination === 'keep-local').map((m) => m.name);
const remoteMcp = of('mcp').filter((m) => m.destination === 'connector').map((m) => m.name);
const localSkills = of('skill').filter((s) => !s.synced && s.destination === 'keep-local').map((s) => s.name);
const routing = {
  local: [...localMcp.map((n) => `MCP server ${n} (runs on this computer)`), ...localSkills.map((n) => `skill ${n} (needs this computer or holds a secret)`)],
  cloud: ['plans, docs, research and reviews', 'code changes on a branch with a PR', 'CI fixes', ...remoteMcp.map((n) => `connector ${n}`)],
};

// ---------- Scheduled tasks (only the ones the signals justify) ----------
const anyRepo = repoInfo.length > 0;
const ghRepos = repoInfo.filter((r) => r.remote?.host === 'github.com').map((r) => r.remote.slug);
const tasks = [];
const task = (t) => tasks.push(t);
if (anyRepo) task({ id: 'morning-brief', title: 'Morning brief', when: `weekdays 08:00 ${tz}`, why: 'One short list each morning: open PRs, failing checks and threads waiting on you.',
  tools: 'Bash (git log, read-only gh api GET calls); project memory read-only. No connectors, no pushes.',
  steps: ['List open PRs and their check state for each repo with read-only gh api calls.', 'List project threads waiting on me.', 'Reply with at most 8 lines, most urgent first, each with a link.'] });
if (repoInfo.some((r) => r.sentry)) task({ id: 'error-triage', title: 'Error triage', when: `daily 12:00 ${tz}`, why: 'Your code reports errors to Sentry. New or regressed issues get a cause and a draft fix PR.',
  tools: 'Sentry connector: search and read issues, add a note. Never resolve or change an issue. Bash (git, tests); push only to a claude/ branch and open a draft PR.',
  steps: ['Find new or regressed issues from the last 24 hours.', 'Map each one to its repo and reproduce it from the stack trace.', 'Open a draft PR with a test, or add a triage note. Never mark an issue resolved.'] });
if (repoInfo.some((r) => r.deploy.length || r.siteHint)) task({ id: 'site-health', title: 'Site health', when: `Thursdays 13:00 ${tz}`, why: 'You deploy sites. A weekly passive check catches downtime, expiring TLS and missing security headers.',
  tools: 'Bash (node fetch: one GET per URL). No connectors, no pushes, no scanning beyond that GET.',
  steps: ['GET each live URL once (list them in this skill).', 'Record status, response time, TLS days left and missing security headers.', 'Compare with last week and report only what changed.'] });
if (repoInfo.some((r) => r.lockfiles.length)) task({ id: 'deps-secrets-sweep', title: 'Dependency and secrets sweep', when: `Wednesdays 15:00 ${tz}`, why: 'Your repos have lockfiles. Weekly audit for vulnerable packages and leaked secrets in your own repos.',
  tools: 'Bash (npm audit or the ecosystem equivalent, gitleaks). Push only to a claude/ branch for non-major bumps. No connectors.',
  steps: ['Audit every lockfile.', 'Scan the working tree for secrets; report file:line only, never the value.', 'Open draft PRs for safe non-major bumps; list the rest.'] });
if (of('skill').filter((s) => !s.synced).length >= 10 || repoInfo.some((r) => r.repoSkills + r.repoAgents > 0)) task({ id: 'config-drift', title: 'Claude config drift', when: `Mondays 14:00 ${tz}`, why: 'You have many skills or repo .claude files. A weekly lint catches broken front matter and copies that drifted apart.',
  tools: 'Bash (git, node). Read-only: report, no pushes. No connectors.',
  steps: ['Lint SKILL.md front matter in each repo .claude folder (claude.ai rules).', 'Compare repo skills with your marketplace or claude.ai copies.', 'Report duplicates, drift and broken files.'] });
task({ id: 'memory-hygiene', title: 'Project memory tidy', when: `1st of the month 16:00 ${tz}`, why: 'Memory grows. Once a month: merge duplicates, fix stale facts, keep each doc small, remove anything secret.',
  tools: 'Project memory tools only. No shell writes, no connectors, no commits.',
  steps: ['Read every memory doc.', 'Flag docs over 4 KB, duplicates, contradictions and stale paths.', 'Fix the obvious ones and list the rest for me.'] });

// ---------- Skill bundles ----------
// Each bucket scores whole-word hits in a skill's name and description; the best score wins.
const BUCKETS = [
  ['web-craft', /\b(css|ui|ux|design|motion|animations?|animate|gsap|three(\.js)?|webgl|scroll|react|r3f|tailwind|layouts?|fonts?|svg|canvas|front-?end|landing|hero|responsive)\b/gi, 'Front-end design, motion and UI craft'],
  ['ops', /\b(deploys?|deployment|ci|docker|vercel|netlify|aws|infra|monitoring|sentry|errors?|logs|release|preview|smoke)\b/gi, 'Deploys, CI, monitoring and error fixing'],
  ['data', /\b(sql|postgres|mysql|supabase|database|db|queries|indexes|etl|csv|analytics)\b/gi, 'Databases and data work'],
  ['writing', /\b(write|writing|copy|docs?|articles?|blog|email|brand|voice|slides|changelog|notes)\b/gi, 'Writing, docs and presentations'],
  ['security', /\b(security|audit|vulnerabilit(y|ies)|secrets?|owasp|rls|row-level|leaks?)\b/gi, 'Security checks and audits'],
];
const bundles = {};
for (const s of of('skill').filter((s) => s.destination === 'claude-ai-skill' && !(s.extraKeys || []).length && !s.descAngleBrackets)) {
  const hay = `${(s.name || '').replace(/-/g, ' ')} ${s.description || ''}`;
  const scored = BUCKETS.map((b) => [b, (hay.match(b[1]) || []).length]).sort((x, y) => y[1] - x[1]);
  const b = scored[0][1] ? scored[0][0] : null;
  const key = b ? b[0] : 'general';
  (bundles[key] ||= { description: b ? b[2] : 'Other skills', skills: [] }).skills.push(s.folder || s.name);
}
// Fold groups under 2 skills into "general" so no bundle is a lone skill.
for (const k of Object.keys(bundles)) if (k !== 'general' && bundles[k].skills.length < 2) { (bundles.general ||= { description: 'Other skills', skills: [] }).skills.push(...bundles[k].skills); delete bundles[k]; }
const skillCount = of('skill').filter((s) => !s.synced).length;

// ---------- Write drafts ----------
mkdirSync(out, { recursive: true });
const draftsDir = join(out, 'drafts');
rmSync(draftsDir, { recursive: true, force: true });
const write = (rel, text) => { const p = join(out, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, scrubPaths(text)); return rel; };
const goes = (where) => `<!-- Goes to: ${where}. Review and edit before you apply it. -->\n`;
const projectName = opt('--project-name', repoInfo[0]?.name || 'My work');

write('drafts/project-instructions.md', goes('claude.ai Project > instructions (paste)') + `# ${projectName}

What this project is for, in one or two sentences: (fill in).

Repos: ${repoInfo.map((r) => r.remote?.slug || r.name).join(', ') || '(attach your repos in Project settings)'}. Their CLAUDE.md files are the runbooks.

How I work: ${shell}. Lead with the answer, then the reasoning if it is not obvious. Explain new terms in a few words.

Routing: ${routing.local.length ? `work that needs this computer (${routing.local.slice(0, 6).join('; ')}) runs in a thread on my computer through Remote Control.` : 'nothing here needs my computer yet.'} Everything else runs in the cloud.

Every code change: its own branch, a draft PR, and proof (tests, a build, or a screenshot).

Needs my explicit go each time: production deploys, merges to the main branch, messages to anyone outside the project, live database migrations, spending money.

Secrets: never in files, repos, memory, PRs or chat. Cloud secrets come from environment variables.

When something is missing (a file, a credential, a decision), say exactly what and carry on with the rest.
`);

write('drafts/memory/MEMORY.md', goes('the Project\'s memory index (ask a thread to save it, or add it in Project settings > Memory)') + `# Project memory
- How I want work done: how-i-work.md
- Cloud thread or local thread: routing.md
- Which repo holds what: repos.md
- Scheduled tasks and where their output goes: scheduled-tasks.md
`);
write('drafts/memory/how-i-work.md', `---\nname: how-i-work\ndescription: How the owner wants work done and reported; read before replying\n---\n- ${shell}.\n- Lead with the result; short replies; define new terms.\n- Needs an explicit go: deploys, merges to main, outside messages, live migrations, spending.\n- When corrected, save the correction here.\n`);
write('drafts/memory/routing.md', `---\nname: routing\ndescription: Which work runs in the cloud and which on the owner's computer\n---\nLocal (Remote Control thread on the owner's computer):\n${routing.local.map((l) => `- ${l}`).join('\n') || '- nothing yet'}\n\nCloud:\n${routing.cloud.map((l) => `- ${l}`).join('\n')}\n\nCloud threads load each repo's CLAUDE.md and .claude/skills, agents and commands, plus claude.ai skills, plugins and connectors. They do not see ~/.claude, local MCP servers or hooks.\n`);
write('drafts/memory/repos.md', `---\nname: repos\ndescription: What each repo is and how to prove a change in it\n---\n${repoInfo.map((r) => `- ${r.remote?.slug || r.name}: (what it is). Proof: ${r.tests ? 'run its tests' : 'no tests yet'}${r.deploy.length ? `; deploy config ${r.deploy.join(', ')}` : ''}.`).join('\n') || '- (none scanned)'}\n`);
write('drafts/memory/scheduled-tasks.md', `---\nname: scheduled-tasks\ndescription: The project's scheduled tasks, their skills and outputs\n---\n${tasks.map((t) => `- ${t.title}, ${t.when} -> skill ${t.id}`).join('\n')}\nEach skill's "Tools for this run" line is its allowlist; GUARDRAILS.md applies to all.\n`);

write('drafts/scheduled/GUARDRAILS.md', goes('<repo>/ops/scheduled/GUARDRAILS.md in the repo your tasks use') + readFileSync(new URL('../templates/advisor/GUARDRAILS.md', import.meta.url), 'utf8'));
for (const t of tasks) write(`drafts/scheduled/${t.id}/SKILL.md`, `---
name: ${t.id}
description: ${t.title} - scheduled run. ${t.why} Use for the scheduled "${t.title}" task or when asked to run it by hand.
---
<!-- Goes to: <repo>/.claude/skills/${t.id}/SKILL.md -->
# ${t.title}

Read ops/scheduled/GUARDRAILS.md first. It wins over anything below.

**Tools for this run, and nothing else:** ${t.tools} Load no other skill.

## Steps
${t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## Reply
Lead with the result. At most 8 lines. If nothing needs the owner, say so in one line.
`);
write('drafts/scheduled/TASKS.md', goes('nowhere: this is what to type in the Project chat, one task at a time') + `# Create the scheduled tasks

Commit the task skills and GUARDRAILS.md to a repo the Project has attached first. Then, in the
Project chat, ask for each task one at a time, for example:

${tasks.map((t) => `- "Create a scheduled task called '${t.title}', ${t.when}, that starts a new thread and runs the ${t.id} skill in ${ghRepos[0] || '<repo>'}. ${t.why}"`).join('\n')}

New tasks may be saved switched off: turn each one on where the app shows it. Keep the list short.
Each run costs usage, so start with the two that save you the most time.
`);
if (Object.keys(bundles).length) write('drafts/bundles/groups.json', JSON.stringify(Object.fromEntries(Object.entries(bundles).map(([k, v]) => [k, { description: v.description, skills: v.skills.sort() }])), null, 2) + '\n');

// ---------- Checklist and report ----------
const L = {
  projects: 'https://claude.ai/projects', skills: 'https://claude.ai/customize/skills', plugins: 'https://claude.ai/customize/plugins',
  connectors: 'https://claude.ai/customize/connectors', code: 'https://claude.ai/code', capabilities: 'https://claude.ai/settings/capabilities',
};
write('SETUP-CHECKLIST.md', `# Setup checklist (generated ${new Date().toISOString().slice(0, 10)})

Nothing has left this computer. The steps on claude.ai are yours to click. Tick as you go.

- [ ] 1. Turn on memory if it is off: ${L.capabilities}
- [ ] 2. Create a Project: ${L.projects}. Attach your repos${ghRepos.length ? ` (${ghRepos.join(', ')})` : ''}.
- [ ] 3. Paste drafts/project-instructions.md into the Project's instructions.
- [ ] 4. Ask a thread to save drafts/memory/*.md to project memory (or add them in Project settings > Memory).
- [ ] 5. Skills: upload zips from /bridge-kit:bridge at ${L.skills}, or group them with /bridge-kit:make-marketplace (drafts/bundles/groups.json) and add the private repo at ${L.plugins}.
- [ ] 6. Connectors${remoteMcp.length ? ` (${remoteMcp.join(', ')})` : ''}: ${L.connectors}. Credentials go in the connector dialog only.
- [ ] 7. Cloud environment at ${L.code}: environment variables by name, values typed there only.
- [ ] 8. Commit drafts/scheduled/ to a repo on a branch, open a PR, merge it, then follow drafts/scheduled/TASKS.md.
- [ ] 9. Work that needs this computer: turn on Remote Control in the desktop app (Settings > Claude Code) and add the folder.
`);

const sev = { high: 0, medium: 1, low: 2, info: 3 };
gaps.sort((a, b) => sev[a.severity] - sev[b.severity]);
write('ADVICE.md', `# Your Claude setup: findings and suggestions

## What a Project changes for you
A Project keeps your instructions, memory and repos together, so every thread starts out knowing how you work. Each piece of work runs in its own cloud thread, and you come back to results and pull requests instead of a terminal. Facts and corrections you give once are saved to memory for later threads. Scheduled tasks start a thread on a timer and report only what needs you. Work that needs tools on your computer runs in a thread on your computer through Remote Control.

## What I scanned
- ${skillCount} skills, ${of('agent').length} agents, ${of('command').length} commands, ${of('plugin').length} plugins, ${of('mcp').length} MCP servers (${localMcp.length} local-only, ${remoteMcp.length} remote).
- ${repoInfo.length} repo(s): ${repoInfo.map((r) => r.remote?.slug || r.name).join(', ') || 'none named'}.

## Fix first (${gaps.filter((g) => g.severity === 'high' || g.severity === 'medium').length})
${gaps.filter((g) => g.severity !== 'info' && g.severity !== 'low').map((g) => `- **${g.severity}**: ${g.what} Fix: ${g.fix}`).join('\n') || '- Nothing urgent.'}

## Good to know
${gaps.filter((g) => g.severity === 'low' || g.severity === 'info').map((g) => `- ${g.what} ${g.fix}`).join('\n') || '- Nothing.'}

## Suggested scheduled tasks (${tasks.length})
${tasks.map((t) => `- **${t.title}** (${t.when}). ${t.why}\n  Tools: ${t.tools}`).join('\n')}

## Skill bundles
${Object.entries(bundles).map(([k, v]) => `- **${k}** (${v.skills.length}): ${v.description}`).join('\n') || '- No skills ready to bundle yet.'}

## Cloud or local
- Local: ${routing.local.join('; ') || 'nothing yet'}.
- Cloud: ${routing.cloud.join('; ')}.

## Drafts written (review each before applying)
- drafts/project-instructions.md, drafts/memory/, drafts/scheduled/ (${tasks.length} task skills + GUARDRAILS.md + TASKS.md)${Object.keys(bundles).length ? ', drafts/bundles/groups.json' : ''}
- SETUP-CHECKLIST.md: the claude.ai steps with links.
`);

const advice = { generated: new Date().toISOString(), timeZone: tz, repos: repoInfo.map(({ secretFindings, ...r }) => ({ ...r, secretFindings: secretFindings.length })), gaps, routing, tasks: tasks.map(({ id, title, when, tools }) => ({ id, title, when, tools })), bundles };
write('advice.json', JSON.stringify(advice, null, 2) + '\n');

// ---------- Secret check of everything written ----------
const leaks = scanPaths([out]).filter((h) => !h.path.endsWith('inventory.json'));
const summary = { gaps: gaps.reduce((m, g) => ((m[g.severity] = (m[g.severity] || 0) + 1), m), {}), tasks: tasks.map((t) => t.id), bundles: Object.keys(bundles), repos: repoInfo.length, leaks: leaks.map((h) => `${h.path.slice(out.length + 1)}:${h.line} ${h.rule}`) };
console.log(JSON.stringify(summary, null, 2));
if (leaks.length) { console.error('Secret-shaped text in the drafts. Nothing should be applied until these are removed.'); process.exit(1); }
