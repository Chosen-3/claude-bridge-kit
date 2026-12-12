# Bridge Kit

**A Claude Code plugin that runs on your computer and sets you up for
[claude.ai Projects](https://claude.ai/projects).** Run `/bridge-kit:advise` and it:

1. **Scans** your Claude Code setup (skills, agents, commands, plugins, MCP servers, settings) and
   the repos you name. It reads names and shapes only, never secret values.
2. **Explains** in plain words what a Project would do for you: instructions every thread starts
   with, memory that carries over, threads that work while you are away, scheduled tasks, and
   threads on your own computer when the work needs it.
3. **Suggests** what fits your setup and writes drafts for you to review: project instructions, a
   memory layout, scheduled tasks with a least-privilege tool line each plus shared guardrails,
   skill bundles, and which work belongs in the cloud or on your computer.
4. **Flags gaps**: secret-shaped strings in skills or repos (reported as `file:line` only), `.env`
   files git would commit, skills claude.ai would refuse, MCP names that clash, repos with no
   CLAUDE.md, CI or tests, and hooks that won't run in the cloud.
5. **Walks setup** one step at a time. It changes a local file only after you say yes to that
   change, and the claude.ai steps come as a checklist with links for you to click.

Nothing leaves your machine. Every draft is secret-scanned before the run ends.

## Install
```
claude plugin marketplace add Chosen-3/claude-bridge-kit
claude plugin install bridge-kit@bridge-kit
```
Then, in Claude Code, from any folder:
```
/bridge-kit:advise
```
It asks which repos you work in and what you use Claude for, then runs. Needs Node 18 or newer
(Claude Code already has it). No other dependencies.

What you get, in `~/claude-bridge/<date>/advice/`:
| File | What it is |
|---|---|
| `ADVICE.md` | The report: how Projects help you, fix-first list, suggested tasks, bundles, routing |
| `SETUP-CHECKLIST.md` | The claude.ai steps, in order, with links |
| `drafts/project-instructions.md` | Paste into your Project's instructions |
| `drafts/memory/` | A memory index and starter docs |
| `drafts/scheduled/` | One skill per suggested task, `GUARDRAILS.md`, and `TASKS.md` with the words to ask for each task |
| `drafts/bundles/groups.json` | Skill groups for `/bridge-kit:make-marketplace` |

## Why
Cloud project threads load your repo's `.claude/` folder, claude.ai skills and plugins, and
claude.ai connectors. They don't see `~/.claude`, local stdio MCP servers, hooks, or your CLI's auto
memory. Bridge Kit sorts each local piece into the place that does reach them, or tells you it
has to stay local.

## Options and updates
Claude Code asks for an output folder at install (default `~/claude-bridge`). Update later with
`claude plugin update bridge-kit@bridge-kit`.

## All commands
| Command | Does |
|---|---|
| `/bridge-kit:advise` | Scan, explain, suggest, then set up step by step with a yes before each change |
| `/bridge-kit:bridge` | Whole flow: inventory → sort → build → secret check → `UPLOAD-CHECKLIST.md` |
| `/bridge-kit:inventory` | Names-only list of your setup with a suggested destination per item |
| `/bridge-kit:package-skill <folder>` | One skill → claude.ai-ready zip |
| `/bridge-kit:make-marketplace` | A git repo of skills → private plugin marketplace, no copies |
| `/bridge-kit:distill-memory` | Auto memory → short subject docs for a Project |
| `/bridge-kit:handoff` | This session → `docs/handoffs/<date>-<topic>.md` for a cloud thread |

Scripts also run on their own (Node 18+, no dependencies):
```
node scripts/advise.mjs --inventory inventory.json --out ./advice --repo ~/code/my-app
node scripts/inventory.mjs --out inventory.json
node scripts/pack-skill.mjs ~/.claude/skills/my-skill ./out
node scripts/secret-scan.mjs ./out
node scripts/make-marketplace.mjs ~/my-skills-repo groups.json --name my-skills
```

## Safety
- Read-only scan by name. MCP `env` and `headers` are reduced to key names; settings to key names.
- Every packaged file is secret-scanned; a hit blocks that zip and is reported as `path:line rule` only.
- Your home path is replaced with `~` in packaged text files.
- Memory is opt-in (`scan_memory`), and the distill step drops personal, health, family, money and machine-specific notes.
- Two read-only helper agents (no write, shell or network tools): `bridge-classifier`, `secret-auditor`.
- One optional SessionStart hook prints a line when local skills drift from their claude.ai synced copies (`drift_nudge`, on by default).

## Where it works
| Part | Claude Code | claude.ai / Cowork |
|---|---|---|
| Skills | yes | yes (no local machine to scan) |
| Agents, hook | yes | Cowork only |
| Scripts | yes | no |

There's no top-level `bin/`, so the plugin also installs on claude.ai, but the scan only makes
sense in Claude Code on your own computer. claude.ai syncs marketplaces only from private
repositories, so to use it there, download this repo as a zip and use **Upload plugin** at
claude.ai/customize/plugins.

## License
MIT
