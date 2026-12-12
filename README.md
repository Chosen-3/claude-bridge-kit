# Bridge Kit

**A Claude Code plugin that runs on your computer.** It scans your local Claude Code setup and
packages it for [claude.ai Projects](https://claude.ai) and cloud sessions: skill zips that the
upload accepts, a plugin marketplace for groups of skills, a repo `.claude/` folder, a connector
list, distilled memory docs and draft project instructions. Nothing leaves your machine until you
upload it yourself.

## Why
Cloud project threads load your repo's `.claude/` folder, claude.ai skills and plugins, and
claude.ai connectors. They don't see `~/.claude`, local stdio MCP servers, hooks, or your CLI's auto
memory. Bridge Kit sorts each local piece into the place that does reach them, or tells you it
has to stay local.

## Install
```
claude plugin marketplace add Chosen-3/claude-bridge-kit
claude plugin install bridge-kit@bridge-kit
```
Claude Code asks for an output folder (default `~/claude-bridge`). Update later with
`claude plugin update bridge-kit@bridge-kit`.

## Use
| Command | Does |
|---|---|
| `/bridge-kit:bridge` | Whole flow: inventory → sort → build → secret check → `UPLOAD-CHECKLIST.md` |
| `/bridge-kit:inventory` | Names-only list of your setup with a suggested destination per item |
| `/bridge-kit:package-skill <folder>` | One skill → claude.ai-ready zip |
| `/bridge-kit:make-marketplace` | A git repo of skills → private plugin marketplace, no copies |
| `/bridge-kit:distill-memory` | Auto memory → short subject docs for a Project |
| `/bridge-kit:handoff` | This session → `docs/handoffs/<date>-<topic>.md` for a cloud thread |

Scripts also run on their own (Node 18+, no dependencies):
```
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
