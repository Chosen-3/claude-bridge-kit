#!/usr/bin/env node
// End-to-end checks against a throwaway fake home. Run: node test/run.mjs
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import assert from 'node:assert/strict';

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
console.log('ok secret-scan\nALL PASS');
