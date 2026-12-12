<p align="center">
  <img src="assets/hero.svg" alt="Bridge Kit: scan, explain, suggest, flag, set up" width="100%">
</p>

<p align="center">
  <a href="https://github.com/Chosen-3/claude-bridge-kit/actions/workflows/validate.yml"><img src="https://github.com/Chosen-3/claude-bridge-kit/actions/workflows/validate.yml/badge.svg" alt="validate"></a>
  <img src="https://img.shields.io/badge/version-0.2.0-0f172a" alt="version 0.2.0">
  <img src="https://img.shields.io/badge/node-18%2B-0f172a" alt="Node 18+">
  <img src="https://img.shields.io/badge/dependencies-none-0f172a" alt="no dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0f172a" alt="MIT"></a>
</p>

# Bridge Kit

Bridge Kit is a Claude Code plugin. It reads the skills, MCP servers and repos you already use,
then drafts what a [claude.ai Project](https://claude.ai/projects) needs: instructions, memory,
scheduled tasks and skill bundles. It also lists what is broken or unsafe in your setup. Setup
runs one step at a time, and it asks before it changes any file.

```
claude plugin marketplace add Chosen-3/claude-bridge-kit
claude plugin install bridge-kit@bridge-kit
```
Then type `/bridge-kit:advise` in any Claude Code session.

<p align="center">
  <img src="assets/advise-run.svg" alt="A /bridge-kit:advise run: fix-first list, suggested scheduled tasks, and the first setup step waiting for a yes" width="92%">
  <br><sub>Output from a run on a demo setup: 11 skills, 2 MCP servers, and one Next.js repo that uses Sentry and Netlify.</sub>
</p>

## What it does

| Step | What happens |
|---|---|
| 1. Scan | Reads your skills, agents, commands, plugins, MCP servers and settings, plus the repos you name. It records names and shapes. MCP `env` and `headers` are reduced to their key names, so no secret value reaches a report. |
| 2. Explain | Tells you, in plain words, what a Project changes for your setup. Every thread starts with your instructions and memory, work keeps going while you're away, checks run on a schedule, and work that needs your machine runs in a thread on it. |
| 3. Suggest | Writes drafts you can edit: project instructions, a memory layout, scheduled tasks, skill bundles, and a list of which work belongs in the cloud or on your computer. |
| 4. Flag | Lists problems, most serious first (see below). |
| 5. Set up | Shows each change and waits for your yes. The steps on claude.ai come as a checklist with links, because you do those yourself. |

### What it flags
- Strings shaped like secrets in skills or repos. The report shows `file:line rule` and a note to rotate the key.
- `.env` files that `.gitignore` doesn't cover.
- Skills that claude.ai would refuse, because their front matter has a key other than `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`, or their description contains `<` or `>`. On claude.ai, one such skill makes the whole plugin fail to sync.
- MCP servers whose names differ only in letter case. PowerShell's `ConvertFrom-Json` fails on those.
- Repos with no `CLAUDE.md`, CI or tests. A cloud thread reads `CLAUDE.md` as its runbook and needs a test or build to prove a change.
- Hooks and `.mcp.json` files, which cloud project threads don't run.

### Which scheduled tasks it suggests
Each task is a skill with a "Tools for this run, and nothing else" line, so a run only touches the
tools it needs. All tasks share one `GUARDRAILS.md`. It forbids deploys, merges, outside messages
and live migrations without your typed go, keeps changes on a `claude/` branch with a draft PR,
and reports secrets by location only.

| Task | Suggested when | Default time |
|---|---|---|
| Morning brief | you named a repo | weekdays 08:00 |
| Error triage | a repo uses Sentry | daily 12:00 |
| Site health | a repo has a deploy config or a CNAME | Thursdays 13:00 |
| Dependency and secrets sweep | a repo has a lockfile | Wednesdays 15:00 |
| Claude config drift | 10+ skills, or repo `.claude` files | Mondays 14:00 |
| Project memory tidy | always | 1st of the month 16:00 |

Times use your computer's time zone. To create a task, type the sentence for it from
`drafts/scheduled/TASKS.md` into your Project chat.

## What you get

Files go to `~/claude-bridge/<date>/advice/`. You choose the base folder when you install.

```text
advice/
├── ADVICE.md                  the report: what a Project changes for you, problems, tasks, bundles, routing
├── SETUP-CHECKLIST.md         the claude.ai steps, in order, with links
├── advice.json                the same findings as data
└── drafts/
    ├── project-instructions.md    paste into your Project's instructions
    ├── memory/                    MEMORY.md index + how-i-work, routing, repos, scheduled-tasks
    ├── scheduled/                 GUARDRAILS.md, TASKS.md, one SKILL.md per task
    └── bundles/groups.json        skill groups for /bridge-kit:make-marketplace
```

## What a cloud thread can see

A project thread in the cloud loads some of your setup and not the rest:

| Reaches a cloud thread | Stays on your computer |
|---|---|
| The repo's `CLAUDE.md` and `.claude/` skills, agents, commands | `~/.claude` (your personal skills, agents, settings) |
| Skills and plugins on your claude.ai account | Local (stdio) MCP servers |
| claude.ai connectors (remote MCP) | Hooks, permission rules, `.mcp.json` |
| Project instructions and project memory | Claude Code's auto memory |

Bridge Kit moves each piece to a place a thread can reach. Anything that has to stay on your
computer is listed, and that work runs in a thread on your computer instead.

## All commands

| Command | Does |
|---|---|
| `/bridge-kit:advise` | Scans, explains, drafts, lists problems, then sets up with you step by step |
| `/bridge-kit:bridge` | Packages your setup: lists it, sorts it, builds skill zips and drafts, secret-checks them, and writes `UPLOAD-CHECKLIST.md` |
| `/bridge-kit:inventory` | Lists your setup by name, with where each item should go |
| `/bridge-kit:package-skill <folder>` | Zips one skill in the form claude.ai's skill upload accepts |
| `/bridge-kit:make-marketplace` | Turns a git repo of skills into a plugin marketplace without copying files |
| `/bridge-kit:distill-memory` | Condenses Claude Code's auto memory into short docs for a Project |
| `/bridge-kit:handoff` | Writes this session's state to `docs/handoffs/<date>-<topic>.md` for a cloud thread |

The scripts also run on their own (Node 18+, no dependencies):
```
node scripts/inventory.mjs --out inventory.json
node scripts/advise.mjs --inventory inventory.json --out ./advice --repo ~/code/my-app
node scripts/pack-skill.mjs ~/.claude/skills/my-skill ./out
node scripts/secret-scan.mjs ./out
node scripts/make-marketplace.mjs ~/my-skills-repo groups.json --name my-skills --claude-ai
```

## Safety

Bridge Kit doesn't upload, push, install or change anything on claude.ai. You do those steps from
the checklist. Before it edits a local file, it shows you the file or the diff and waits for a yes.

Every draft and zip is secret-scanned. A hit stops the run, or blocks that one zip, and is
reported as `path:line rule` without the value. Your home folder path is replaced with `~`.

Memory scanning is off unless you turn on `scan_memory`, and the distill step leaves out personal,
health, family, money and machine-specific notes. The two helper agents, `bridge-classifier` and
`secret-auditor`, have no write, shell or network tools. One hook runs at session start and prints
a line when local skills differ from their claude.ai copies (`drift_nudge`, on by default).

## Where it works

| Part | Claude Code | claude.ai / Cowork |
|---|---|---|
| Skills | yes | yes, but there is no local setup to scan |
| Agents, hook | yes | Cowork only |
| Scripts | yes | no |

claude.ai syncs plugin marketplaces only from private repositories. To use this plugin there,
download the repo as a zip and use Upload plugin at
[claude.ai/customize/plugins](https://claude.ai/customize/plugins).

## Project structure

```text
.claude-plugin/   plugin.json, marketplace.json, icon
skills/           advise, bridge, inventory, package-skill, make-marketplace, distill-memory, handoff
agents/           bridge-classifier, secret-auditor (read-only)
scripts/          advise, inventory, pack-skill, sanitize-frontmatter, secret-scan, make-marketplace, drift-nudge, zip, lib
templates/        project instructions, memory doc, upload checklist, advisor/GUARDRAILS.md
hooks/            SessionStart drift note
assets/           README animations (SVG) and build-svgs.mjs, which rebuilds them from an advise run
test/run.mjs      end-to-end tests against a throwaway home folder
```

## Develop

```
node test/run.mjs                     # end-to-end tests, no network
claude plugin validate . --strict     # manifest, skills, agents, hook
node scripts/secret-scan.mjs .        # must report 0 findings
```
CI runs all three on every push.

## Notes

Bridge Kit is an independent community plugin, not made or endorsed by Anthropic. Feature names
and links match the [Claude Code docs](https://code.claude.com/docs) as of December 2026.

MIT licensed. See [LICENSE](LICENSE).
