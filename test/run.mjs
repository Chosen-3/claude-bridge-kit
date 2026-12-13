#!/usr/bin/env node
// End-to-end checks against a throwaway fake home. Run: node test/run.mjs
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, truncateSync, rmSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { scanPaths, scanRepo } from '../scripts/secret-scan.mjs';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const home = mkdtempSync(join(tmpdir(), 'bk-home-'));
const cdir = join(home, '.claude');
const env = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: cdir };
const run = (script, args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { env, encoding: 'utf8' });
const w = (p, t) => { mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, t); };
const fakeKey = ['gh', 'p_', 'A'.repeat(36)].join(''); // built at runtime so this file has no literal token

w(join(cdir, 'skills/clean-skill/SKILL.md'), `---\nname: clean-skill\ndescription: A clean test skill.\nargument-hint: "[x]"\nuser-invocable: true\n---\nSee ${home}/notes.md for details.\n`);
w(join(cdir, 'skills/clean-skill/references/more.md'), `Path ${home}/x\n`);
w(join(cdir, 'skills/leaky-skill/SKILL.md'), `---\nname: leaky-skill\ndescription: Has a token.\n---\ntoken here ${fakeKey}\n`);
w(join(cdir, 'skills/local-skill/SKILL.md'), `---\nname: local-skill\ndescription: Local only.\n---\nRun C:\\Tools\\a.ps1 then open localhost:8188 and blender, then C:\\Users\\x\\y.\n`);
w(join(cdir, 'skills/synced/acct_1/clean-skill/SKILL.md'), `---\nname: clean-skill\ndescription: older synced copy\n---\n`);
w(join(cdir, 'agents/reviewer.md'), '---\nname: reviewer\ndescription: x\n---\n');
w(join(cdir, 'commands/handoff.md'), 'x');
w(join(cdir, 'settings.json'), JSON.stringify({ hooks: { PreToolUse: [] }, env: { SECRET_THING: 'hidden-v1' }, permissions: { allow: ['Bash(ls)'] } }));
w(join(home, '.claude.json'), JSON.stringify({ mcpServers: { blender: { command: 'C:/x/uvx.exe', args: [], env: { API_KEY: 'hidden-v1' } }, remote: { type: 'http', url: 'https://mcp.example.com', headers: { Authorization: 'Bearer hidden-v1' } } } }));
w(join(cdir, 'projects/p1/memory/a.md'), '# note');

// inventory
const inv = run('inventory.mjs', ['--out', join(home, 'inv.json'), '--memory']);
assert.equal(inv.status, 0, inv.stderr);
const invText = readFileSync(join(home, 'inv.json'), 'utf8');
assert.ok(!invText.includes('hidden-v1'), 'inventory leaked a value');
const items = JSON.parse(invText).items;
const by = (k, n) => items.find((i) => i.kind === k && i.name === n);
assert.equal(by('skill', 'clean-skill').destination, 'claude-ai-skill');
assert.equal(by('skill', 'leaky-skill').destination, 'keep-local');
assert.equal(by('skill', 'local-skill').destination, 'keep-local');
assert.equal(by('mcp', 'blender').destination, 'keep-local');
assert.equal(by('mcp', 'remote').destination, 'connector');
assert.deepEqual(by('mcp', 'remote').headerKeys, ['Authorization']);
assert.ok(by('memory', 'p1'));
console.log('ok inventory');

// a skill over 30 MB goes to a plugin marketplace (own home, so the other checks keep their counts)
const bigHome = mkdtempSync(join(tmpdir(), 'bk-big-'));
const bigDir = join(bigHome, '.claude', 'skills', 'big-skill');
w(join(bigDir, 'SKILL.md'), '---\nname: big-skill\ndescription: A large skill.\n---\nx\n');
w(join(bigDir, 'weights.bin'), '');
truncateSync(join(bigDir, 'weights.bin'), 30_000_001);
const bigRun = spawnSync(process.execPath, [join(root, 'scripts', 'inventory.mjs'), '--out', join(bigHome, 'inv.json')],
  { env: { ...env, HOME: bigHome, USERPROFILE: bigHome, CLAUDE_CONFIG_DIR: join(bigHome, '.claude') }, encoding: 'utf8' });
assert.equal(bigRun.status, 0, bigRun.stderr);
const bigItem = JSON.parse(readFileSync(join(bigHome, 'inv.json'), 'utf8')).items.find((i) => i.name === 'big-skill');
assert.equal(bigItem.destination, 'claude-ai-marketplace');
rmSync(bigHome, { recursive: true, force: true });
console.log('ok large skill');

// pack clean skill
const out = join(home, 'out');
const p1 = run('pack-skill.mjs', [join(cdir, 'skills/clean-skill'), out]);
assert.equal(p1.status, 0, p1.stdout + p1.stderr);
const r1 = JSON.parse(p1.stdout);
assert.deepEqual(r1.moved, ['argument-hint', 'user-invocable']);
assert.equal(r1.scrubbedFiles, 2);
const zip = readFileSync(r1.zip);
assert.equal(zip.readUInt32LE(0), 0x04034b50);
const nameLen = zip.readUInt16LE(26); const compLen = zip.readUInt32LE(18);
const firstName = zip.subarray(30, 30 + nameLen).toString();
assert.ok(firstName.startsWith('clean-skill/'), firstName);
const firstData = inflateRawSync(zip.subarray(30 + nameLen, 30 + nameLen + compLen)).toString();
assert.ok(!firstData.includes(home), 'home path survived');
console.log('ok pack-skill', r1.files, 'files', r1.bytes, 'bytes');
if (spawnSync('unzip', ['-v']).status === 0) assert.equal(spawnSync('unzip', ['-tq', r1.zip]).status, 0, 'unzip -t failed');

// pack leaky skill → blocked, no zip, no value printed
const p2 = run('pack-skill.mjs', [join(cdir, 'skills/leaky-skill'), out]);
assert.equal(p2.status, 1);
assert.ok(!p2.stdout.includes(fakeKey));
assert.ok(!existsSync(join(out, 'leaky-skill.zip')));
console.log('ok secret block');

// sanitize keeps metadata order valid
const s = run('sanitize-frontmatter.mjs', [join(cdir, 'skills/clean-skill/SKILL.md')]);
assert.match(s.stdout, /^---\nname: clean-skill\ndescription: A clean test skill.\nmetadata:\n  argument-hint: "\[x\]"\n  user-invocable: true\n---/);
console.log('ok sanitize');

// make-marketplace
const repo = join(cdir, 'skills');
w(join(home, 'groups.json'), JSON.stringify({ 'my-tools': { description: 'd', skills: ['clean-skill', 'local-skill'] } }));
const mm = run('make-marketplace.mjs', [repo, join(home, 'groups.json'), '--name', 'test-skills', '--write']);
assert.equal(mm.status, 0, mm.stderr);
const m = JSON.parse(readFileSync(join(repo, '.claude-plugin/marketplace.json'), 'utf8'));
assert.deepEqual(m.plugins[0].skills, ['./clean-skill', './local-skill']);
w(join(home, 'bad.json'), JSON.stringify({ a: { skills: ['nope'] } }));
assert.equal(run('make-marketplace.mjs', [repo, join(home, 'bad.json')]).status, 1);
assert.match(mm.stderr, /WARN \(claude.ai would refuse\) clean-skill: front-matter key "argument-hint"/);
assert.equal(run('make-marketplace.mjs', [repo, join(home, 'groups.json'), '--claude-ai']).status, 1);
console.log('ok make-marketplace');

// drift nudge
const d = run('drift-nudge.mjs', []);
assert.equal(d.status, 0);
assert.match(d.stdout, /1 local skill\(s\) differ.*clean-skill/);
const off = spawnSync(process.execPath, [join(root, 'scripts/drift-nudge.mjs')], { env: { ...env, CLAUDE_PLUGIN_OPTION_DRIFT_NUDGE: 'false' }, encoding: 'utf8' });
assert.equal(off.stdout, '');
console.log('ok drift-nudge');

// secret-scan CLI
assert.equal(run('secret-scan.mjs', [join(cdir, 'skills/leaky-skill')]).status, 1);
assert.equal(run('secret-scan.mjs', [join(cdir, 'skills/clean-skill')]).status, 0);
console.log('ok secret-scan');

// repo scan: in a git work tree only files git would publish are read
const gr = join(home, 'work', 'git-repo');
w(join(gr, '.gitignore'), '.env.local\ncache/\n');
w(join(gr, '.env.local'), `TOKEN=${fakeKey}\n`);
w(join(gr, 'cache/blob.txt'), `t=${fakeKey}\n`);
w(join(gr, 'src/app.js'), `const k = "${fakeKey}";\n`);
const gi = spawnSync('git', ['init', '-q', gr], { encoding: 'utf8' });
assert.equal(gi.status, 0, `git init failed: ${gi.stderr}`);
// a repo that names a program in core.fsmonitor must not get it run by the scan
const fsmMarker = join(home, 'fsmonitor-ran');
w(join(home, 'fsmonitor-hook.mjs'), `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(fsmMarker)}, 'ran');\n`);
const fsmCmd = `"${process.execPath.replace(/\\/g, '/')}" "${join(home, 'fsmonitor-hook.mjs').replace(/\\/g, '/')}"`;
assert.equal(spawnSync('git', ['-C', gr, 'config', 'core.fsmonitor', fsmCmd], { encoding: 'utf8' }).status, 0);
const repoHits = scanRepo(gr, []);
assert.deepEqual(repoHits.map((h) => h.path.slice(gr.length + 1).replace(/\\/g, '/')), ['src/app.js']);
assert.ok(!existsSync(fsmMarker), 'scanRepo ran the repo\'s core.fsmonitor program');
// GIT_DIR and GIT_WORK_TREE left over from a hook must not point the scan at another repo
const other = join(home, 'work', 'other-repo');
w(join(other, 'readme.txt'), 'hello\n');
assert.equal(spawnSync('git', ['init', '-q', other], { encoding: 'utf8' }).status, 0);
process.env.GIT_DIR = join(other, '.git');
process.env.GIT_WORK_TREE = other;
let envHits;
try { envHits = scanRepo(gr, []); } finally { delete process.env.GIT_DIR; delete process.env.GIT_WORK_TREE; }
assert.deepEqual(envHits.map((h) => h.path.slice(gr.length + 1).replace(/\\/g, '/')), ['src/app.js']);
// a listed file that is gone by the time it is checked is reported, not thrown
const gone = join(gr, 'src', 'gone.js');
const goneSkipped = [];
assert.deepEqual(scanPaths([gone], goneSkipped), []);
assert.deepEqual(goneSkipped, [{ path: gone, code: 'ENOENT' }]);
assert.throws(() => scanPaths([gone]), (e) => e.code === 'ENOENT');
console.log('ok repo scan');

// a file that can't be read is reported as not scanned, never counted clean
const lockedDir = join(home, 'locked');
const locked = join(lockedDir, 'notes.txt');
const lockedSub = join(lockedDir, 'sealed');
w(locked, 'nothing here\n');
w(join(lockedSub, 'inner.txt'), 'nothing here either\n');
const lock = (p) => (process.platform === 'win32'
  ? spawnSync('icacls', [p, '/deny', `${process.env.USERNAME}:(R)`], { encoding: 'utf8' })
  : chmodSync(p, 0o000));
const unlock = (p, mode) => (process.platform === 'win32'
  ? spawnSync('icacls', [p, '/remove:d', process.env.USERNAME], { encoding: 'utf8' })
  : chmodSync(p, mode));
lock(locked);
lock(lockedSub);
let lockHeld = true;
try { readFileSync(locked); lockHeld = false; } catch { /* unreadable, as intended */ }
if (lockHeld) {
  const skipped = [];
  assert.deepEqual(scanPaths([lockedDir], skipped), []);
  const rel = skipped.map((s) => `${s.path.slice(lockedDir.length + 1)} ${['EACCES', 'EPERM'].includes(s.code)}`).sort();
  assert.deepEqual(rel, ['notes.txt true', 'sealed true']);
  assert.throws(() => scanPaths([lockedDir]), (e) => ['EACCES', 'EPERM'].includes(e.code));
  const cli = run('secret-scan.mjs', [lockedDir]);
  assert.equal(cli.status, 1);
  assert.match(cli.stdout, /notes\.txt: not scanned \((EACCES|EPERM)\)/);
  assert.match(cli.stdout, /sealed: not scanned \((EACCES|EPERM)\)/);
}
unlock(locked, 0o644);
unlock(lockedSub, 0o755);
console.log(lockHeld ? 'ok unreadable file' : 'ok unreadable file (skipped: this user can read any file)');

// advise: a fake repo with Sentry, a lockfile, a deploy config, an unignored .env and a leaked key
const r = join(home, 'work', 'shop-site');
w(join(r, '.git/config'), `[remote "origin"]\n\turl = https://someone:${fakeKey}@github.com/acme/shop-site.git\n`);
w(join(r, 'package.json'), JSON.stringify({ dependencies: { '@sentry/node': '1', next: '1' }, scripts: { test: 'node t.js' } }));
w(join(r, 'package-lock.json'), '{}');
w(join(r, 'netlify.toml'), '[build]');
w(join(r, '.gitignore'), 'node_modules\n');
w(join(r, '.env'), 'X=1\n');
w(join(r, 'src/config.js'), `const k = "${fakeKey}";\n`);
w(join(cdir, 'skills/tag-skill/SKILL.md'), '---\nname: tag-skill\ndescription: Use for the <Canvas> element.\n---\nx\n');
w(join(home, '.claude.json'), JSON.stringify({ mcpServers: { Tool: { command: 'a' }, tool: { command: 'b' }, remote: { type: 'http', url: 'https://mcp.example.com' } } }));
assert.equal(run('inventory.mjs', ['--out', join(home, 'inv2.json')]).status, 0);
const kit = join(home, 'kit');
const a = run('advise.mjs', ['--inventory', join(home, 'inv2.json'), '--out', kit, '--repo', r]);
assert.equal(a.status, 0, a.stdout + a.stderr);
const sum = JSON.parse(a.stdout);
for (const t of ['morning-brief', 'error-triage', 'site-health', 'deps-secrets-sweep', 'memory-hygiene']) assert.ok(sum.tasks.includes(t), t);
assert.deepEqual(sum.leaks, []);
const advice = JSON.parse(readFileSync(join(kit, 'advice.json'), 'utf8'));
assert.equal(advice.repos[0].remote.slug, 'acme/shop-site');
const whats = advice.gaps.map((g) => g.what).join('\n');
assert.match(whats, /\.env exists and \.gitignore does not cover it/);
assert.match(whats, /secret-shaped string\(s\): src\/config\.js:1 github-token/);
assert.match(whats, /"tag-skill" has < or >/);
assert.match(whats, /"clean-skill" uses front-matter keys claude.ai refuses: argument-hint, user-invocable/);
assert.match(whats, /"Tool" and "tool" differ only in letter case/);
assert.match(whats, /has no CLAUDE\.md/);
const all = ['ADVICE.md', 'SETUP-CHECKLIST.md', 'advice.json', 'drafts/project-instructions.md', 'drafts/memory/MEMORY.md', 'drafts/scheduled/GUARDRAILS.md', 'drafts/scheduled/TASKS.md', 'drafts/scheduled/error-triage/SKILL.md']
  .map((f) => readFileSync(join(kit, f), 'utf8')).join('\n');
assert.ok(!all.includes(fakeKey), 'advice leaked a token');
assert.ok(!all.includes(home), 'advice leaked the home path');
assert.match(all, /Tools for this run, and nothing else:\*\* Sentry connector/);
// task skills pass the claude.ai front-matter rules
const tf = readFileSync(join(kit, 'drafts/scheduled/site-health/SKILL.md'), 'utf8').match(/^---\n([\s\S]*?)\n---/)[1];
assert.deepEqual(tf.split('\n').map((l) => l.split(':')[0]), ['name', 'description']);
assert.ok(!/[<>]/.test(tf));
console.log('ok advise');

// advise refuses to finish when a draft carries a secret (here via the project name)
const bad = run('advise.mjs', ['--inventory', join(home, 'inv2.json'), '--out', join(home, 'kit2'), '--project-name', fakeKey]);
assert.equal(bad.status, 1);
assert.ok(!bad.stdout.includes(fakeKey) && !bad.stderr.includes(fakeKey));
console.log('ok advise leak guard\nALL PASS');
