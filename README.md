<a name="top"></a>

<p align="center">
  <img src=".github/readme/hero.svg" width="100%" alt="Bridge Kit, a Claude Code plugin. Your Claude Code setup, ready for Projects. Reads your skills, MCP servers and repos, drafts a claude.ai Project for them, and sets it up with you one confirmed step at a time.">
</p>

<h3 align="center">A Claude Code plugin that gets your existing setup working in claude.ai Projects</h3>

<p align="center">
  <a href="#install">Install</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#what-one-run-does">What one run does</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#a-run">A run</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#safety">Safety</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#all-commands">All commands</a>
</p>

<p align="center">
  <a href="https://github.com/Chosen-3/claude-bridge-kit/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/Chosen-3/claude-bridge-kit/validate.yml?style=flat-square&label=validate&labelColor=0b1020&color=5eead4" alt="validate"></a>
  <img src="https://img.shields.io/badge/version-0.2.0-5eead4?style=flat-square&labelColor=0b1020" alt="version 0.2.0">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-5eead4?style=flat-square&labelColor=0b1020" alt="MIT licence"></a>
</p>

<br>

### What it does

Bridge Kit runs inside Claude Code on your own computer. It reads the skills, MCP servers
(the tool servers Claude Code connects to) and repos you already use, then writes the
instructions, memory, scheduled tasks and skill bundles a
[claude.ai Project](https://claude.ai/projects) needs. A Project is a shared workspace on
claude.ai where each piece of work runs in its own cloud thread. Bridge Kit is for anyone who
built up a local Claude Code setup and wants it to work there too.

<p align="center"><img src=".github/readme/stack.svg" width="100%" alt="Built with: Claude Code plugin, Node.js 18+, no npm dependencies, 7 skills, MIT licence."></p>

<a name="install"></a>

### Install

```
claude plugin marketplace add Chosen-3/claude-bridge-kit
claude plugin install bridge-kit@bridge-kit
```

Then type `/bridge-kit:advise` in any Claude Code session. It asks which repos you work in and
what you use Claude for, then runs. Node 18 or newer is all it needs, and Claude Code already
has it.

<a name="what-one-run-does"></a>
<p align="center"><img src=".github/readme/flow.svg" width="100%" alt="What one run does: 1. Scan, lists skills, MCP servers, settings and repos by name; secret values stay out. 2. Explain, says in plain words what a Project changes for your setup. 3. Suggest, writes instructions, memory, scheduled tasks and skill bundles to edit. 4. Flag, finds leaked keys, .env files git would commit, skills claude.ai refuses. 5. Set up, shows each change and waits for a yes; uploads stay yours to click."></p>

- The report lists problems most serious first: strings shaped like secrets (shown as `file:line`, with a note to rotate the key), `.env` files that `.gitignore` misses, skills claude.ai would refuse, MCP names that differ only in letter case, and repos with no `CLAUDE.md`, CI or tests.
- A skill fails on claude.ai when its front matter has a key other than `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`, or when its description contains `<` or `>`. One such skill makes a whole plugin fail to sync.
- Scheduled tasks are suggested only when your repos call for them. Error triage needs Sentry, site health needs a deploy config, and the dependency sweep needs a lockfile.
- Each task skill names the only tools its run may use, and all of them share one `GUARDRAILS.md`. It forbids deploys, merges, outside messages and live migrations without your typed go.

<details><summary><b>When each scheduled task is suggested</b></summary><br>

| Task | Suggested when | Default time |
|---|---|---|
| Morning brief | you named a repo | weekdays 08:00 |
| Error triage | a repo uses Sentry | daily 12:00 |
| Site health | a repo has a deploy config or a CNAME | Thursdays 13:00 |
| Dependency and secrets sweep | a repo has a lockfile | Wednesdays 15:00 |
| Claude config drift | 10+ skills, or repo `.claude` files | Mondays 14:00 |
| Project memory tidy | always | 1st of the month 16:00 |

Times use your computer's time zone. To create a task, type its sentence from
`drafts/scheduled/TASKS.md` into your Project chat.
</details>

<details><summary><b>What a run writes</b></summary><br>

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
</details>

<details><summary><b>What a cloud thread can see</b></summary><br>

| Reaches a cloud thread | Stays on your computer |
|---|---|
| The repo's `CLAUDE.md` and `.claude/` skills, agents, commands | `~/.claude` (your personal skills, agents, settings) |
| Skills and plugins on your claude.ai account | Local (stdio) MCP servers |
| claude.ai connectors (remote MCP) | Hooks, permission rules, `.mcp.json` |
| Project instructions and project memory | Claude Code's auto memory |

Bridge Kit moves each piece to a place a thread can reach. Anything that has to stay on your
computer is listed, and that work runs in a thread on your computer instead.
</details>

<a name="a-run"></a>
<p align="center"><img src=".github/readme/session.svg" width="100%" alt="A /bridge-kit:advise run on a demo setup. Scanned 11 skills, 2 MCP servers, 1 repo (acme/acme-web). Fix first: high, .env exists and .gitignore does not cover it; medium, skill r3f-canvas has < or > in its description; medium, skill standup uses a front-matter key claude.ai refuses: argument-hint; medium, repo acme-web has no CLAUDE.md. Suggested scheduled tasks: morning brief, error triage, site health, dependency and secrets sweep, Claude config drift, project memory tidy. Next: add .env* to .gitignore in acme-web? Nothing changes until you say yes."></p>

The run above is real output from a demo setup: 11 skills, 2 MCP servers, and one Next.js repo
that uses Sentry and Netlify.

<a name="safety"></a>

### Safety

- Bridge Kit doesn't upload, push, install or change anything on claude.ai. You do those steps from the checklist.
- Before it edits a local file, it shows the file or the diff and waits for a yes.
- Every draft and zip is secret-scanned. A hit stops the run, or blocks that one zip, and the report gives `path:line rule` without the value. Your home folder path is replaced with `~`.
- Memory scanning is off unless you turn on `scan_memory`. The distill step leaves out personal, health, family, money and machine-specific notes.
- The `bridge-classifier` and `secret-auditor` agents have no write, shell or network tools. One hook runs at session start and prints a line when local skills differ from their claude.ai copies (`drift_nudge`, on by default).

> [!IMPORTANT]
> claude.ai syncs plugin marketplaces only from private repositories. To use this plugin on claude.ai, download the repo as a zip and use Upload plugin at [claude.ai/customize/plugins](https://claude.ai/customize/plugins). The local scan only works in Claude Code.

<a name="all-commands"></a>

### All commands

| Command | Does |
|---|---|
| `/bridge-kit:advise` | Scans, explains, drafts, lists problems, then sets up with you step by step |
| `/bridge-kit:bridge` | Packages your setup: lists it, sorts it, builds skill zips and drafts, secret-checks them, and writes `UPLOAD-CHECKLIST.md` |
| `/bridge-kit:inventory` | Lists your setup by name, with where each item should go |
| `/bridge-kit:package-skill <folder>` | Zips one skill in the form claude.ai's skill upload accepts |
| `/bridge-kit:make-marketplace` | Turns a git repo of skills into a plugin marketplace without copying files |
| `/bridge-kit:distill-memory` | Condenses Claude Code's auto memory into short docs for a Project |
| `/bridge-kit:handoff` | Writes this session's state to `docs/handoffs/<date>-<topic>.md` for a cloud thread |

<details><summary><b>Run the scripts directly</b></summary><br>

Node 18+, no dependencies:

```
node scripts/inventory.mjs --out inventory.json
node scripts/advise.mjs --inventory inventory.json --out ./advice --repo ~/code/my-app
node scripts/pack-skill.mjs ~/.claude/skills/my-skill ./out
node scripts/secret-scan.mjs ./out
node scripts/make-marketplace.mjs ~/my-skills-repo groups.json --name my-skills --claude-ai
```
</details>

<details><summary><b>Project structure</b></summary><br>

```text
.claude-plugin/   plugin.json, marketplace.json, icon
skills/           advise, bridge, inventory, package-skill, make-marketplace, distill-memory, handoff
agents/           bridge-classifier, secret-auditor (read-only)
scripts/          advise, inventory, pack-skill, sanitize-frontmatter, secret-scan, make-marketplace, drift-nudge, zip, lib
templates/        project instructions, memory doc, upload checklist, advisor/GUARDRAILS.md
hooks/            SessionStart drift note
test/run.mjs      end-to-end tests against a throwaway home folder
.github/readme/   these README graphics and the script that builds them
```
</details>

<details><summary><b>Develop and rebuild these graphics</b></summary><br>

```
node test/run.mjs                     # end-to-end tests, no network
claude plugin validate . --strict     # manifest, skills, agents, hook
node scripts/secret-scan.mjs .        # must report 0 findings
python3 .github/readme/build.py       # README panels (pip install fonttools brotli uharfbuzz pillow)
```

CI runs the first three on every push. The panels come from the
[premium-readme](https://github.com/Chosen-3/premium-readme) skill: animated SVG with in-SVG CSS
and typefaces baked to paths, so GitHub renders them the same in every browser.
</details>

Bridge Kit is an independent community plugin, not made or endorsed by Anthropic. Feature names
and links match the [Claude Code docs](https://code.claude.com/docs) as of December 2026.

<br>
<p align="center"><img src=".github/readme/footer.svg" width="100%" alt="Bridge Kit. MIT licence."></p>
<p align="center"><sub>MIT LICENCE &nbsp;·&nbsp; BRIDGE KIT &nbsp;·&nbsp; <a href="#top">BACK TO TOP ↑</a></sub></p>
