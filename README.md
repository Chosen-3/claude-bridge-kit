<a name="top"></a>

<p align="center">
  <img src=".github/readme/hero.svg" width="100%" alt="Bridge Kit, a Claude Code plugin. Your local Claude Code setup, packed for claude.ai. Reads your skills, MCP servers and repos, suggests how to set up a claude.ai Project, and packs each piece where claude.ai can load it, checked for secrets first.">
</p>

<h3 align="center">A Claude Code plugin that runs on your computer. Nothing leaves it until you upload it yourself.</h3>

<p align="center">
  <a href="#what-it-does">What it does</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#advise">Advise</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#where-each-piece-goes">Where each piece goes</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#one-run">One run</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#install">Install</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#safety">Safety</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.2.0-c8281e?style=flat-square&labelColor=12161e" alt="Version 0.2.0">
  <img src="https://img.shields.io/badge/license-MIT-c8281e?style=flat-square&labelColor=12161e" alt="MIT License">
  <img src="https://img.shields.io/badge/node-18%2B-c8281e?style=flat-square&labelColor=12161e&logo=nodedotjs&logoColor=ebebe6" alt="Node 18 or newer">
</p>

<br>

### What it does

Claude Code keeps your skills, agents, settings and MCP servers (add-on tools Claude can call) in a `~/.claude` folder on your computer, where claude.ai Projects (shared workspaces on claude.ai) and cloud sessions (Claude Code running on a remote machine) can't see them. Bridge Kit reads that folder, works out where each piece can live on the claude.ai side, and writes the files you'll upload there. It checks every file for secrets and finishes with an upload checklist. `/bridge-kit:advise` goes a step further: it reads your repos too, suggests the Project instructions, memory, scheduled tasks and skill bundles that fit them, and sets them up with you one confirmed step at a time. It's for anyone who built a Claude Code setup on their own computer and wants the same tools on claude.ai.

<a name="where-each-piece-goes"></a>
<p align="center"><img src=".github/readme/bridge.svg" width="100%" alt="Where each piece goes. Each item gets one place to live. On this computer: skills, agents and commands, plugins, MCP servers, settings and hooks, CLAUDE.md files, auto memory. On claude.ai and in the cloud: skill upload, plugin marketplace, repo .claude/ folder, connectors, environment setup, CI and env variables, project memory, already there. A secret check with 13 rules sits at the top of the bridge; an item with a secret is blocked there, reported as path:line rule, and gets no zip. Anything that needs this machine stays here: stdio MCP servers, GPU work, desktop apps, LAN devices."></p>

Cloud project threads load your repo's `.claude/` folder, the skills and plugins on your claude.ai account, and your claude.ai connectors. They don't see `~/.claude`, MCP servers that run as local programs, hooks, or the auto memory Claude Code writes on your computer. Bridge Kit puts each local piece where cloud threads can reach it, or tells you it has to stay local.

<details><summary><b>All nine destinations</b></summary><br>

| Destination | What happens to it |
|---|---|
| `claude-ai-skill` | You upload the zip at [claude.ai/customize/skills](https://claude.ai/customize/skills). It then syncs down to every CLI. |
| `claude-ai-marketplace` | Skills and agents that belong together go into a GitHub plugin marketplace (`/bridge-kit:make-marketplace`), which you add at [claude.ai/customize/plugins](https://claude.ai/customize/plugins). |
| `repo-claude` | Agents, commands, project skills and CLAUDE.md go into the project repo's `.claude/`. Cloud threads load them from the clone. |
| `connector` | A remote (http or sse) MCP server. Add it at [claude.ai/customize/connectors](https://claude.ai/customize/connectors), or with `claude mcp add --web`. |
| `keep-local` | Needs this machine: stdio MCP, GPU, desktop apps, LAN, Windows paths. Run that work in a Remote Control thread on this computer. |
| `environment-setup-script` | Your user CLAUDE.md and CLIs. The cloud environment's setup script writes them. |
| `ci-or-environment` | Hooks and permissions don't run in cloud threads, so guardrails become CI checks. Env var names become environment variables, and you enter the values there. |
| `project-memory` | Auto memory, condensed with `/bridge-kit:distill-memory`. |
| `already-on-claude-ai` | A synced copy exists. Nothing to do unless it drifted. |

</details>

<a name="one-run"></a>
<p align="center"><img src=".github/readme/flow.svg" width="100%" alt="One run of /bridge-kit:bridge: 1. Inventory, lists your setup by name; server env and headers show as key names only. 2. Sort, a read-only agent gives each item one destination and a one-line reason. 3. Build, writes skill zips, a repo .claude/ folder, a connector list and draft instructions. 4. Secret check, scans every file; a hit blocks that zip and shows only path:line rule. 5. Checklist, stops at UPLOAD-CHECKLIST.md; you upload from your browser, when you say go."></p>

`/bridge-kit:bridge` does all five steps and writes everything into a dated folder. The other commands each do one piece of it:

| Command | What it does |
|---|---|
| `/bridge-kit:advise` | Scans your setup and repos, drafts a Project setup, lists problems, then sets it up with you step by step |
| `/bridge-kit:bridge` | The whole run: inventory, sort, build, secret check, `UPLOAD-CHECKLIST.md` |
| `/bridge-kit:inventory` | Lists your setup by name only, with a suggested destination for each item |
| `/bridge-kit:package-skill <folder>` | Turns one skill into a zip that claude.ai's upload accepts |
| `/bridge-kit:make-marketplace` | Turns a git repo of skills into a private plugin marketplace, without copying them |
| `/bridge-kit:distill-memory` | Condenses auto memory into short subject docs for a Project |
| `/bridge-kit:handoff` | Writes this session to `docs/handoffs/<date>-<topic>.md` for a cloud thread to pick up |

<a name="advise"></a>

### Advise

`/bridge-kit:advise` asks which repos you work in and what you use Claude for. It then scans, explains in plain words what a Project changes for your setup, drafts the files, lists the problems it found, and walks you through the setup. It shows each change and waits for a yes, and the uploads stay yours to click.

<p align="center"><img src=".github/readme/session.svg" width="100%" alt="A /bridge-kit:advise run on a demo setup. Scanned 11 skills, 2 MCP servers, 1 repo (acme/acme-web). Fix first: high, .env exists and .gitignore does not cover it; medium, skill r3f-canvas has < or > in its description; medium, skill standup uses a front-matter key claude.ai refuses: argument-hint; medium, repo acme-web has no CLAUDE.md. Suggested scheduled tasks: morning brief, error triage, site health, dependency and secrets sweep, Claude config drift, project memory tidy. Next: add .env* to .gitignore in acme-web? Nothing changes until you say yes."></p>

The run above is real output from a demo setup: 11 skills, 2 MCP servers, and one Next.js repo
that uses Sentry and Netlify.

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

### Install

```
claude plugin marketplace add Chosen-3/claude-bridge-kit
claude plugin install bridge-kit@bridge-kit
```

Claude Code asks for an output folder (default `~/claude-bridge`), and each run writes a dated subfolder there. Update later with `claude plugin update bridge-kit@bridge-kit`.

<details><summary><b>Options</b></summary><br>

| Option | Default | What it does |
|---|---|---|
| `output_dir` | `~/claude-bridge` | Where `/bridge-kit:bridge` writes the kit, one dated subfolder per run |
| `scan_memory` | off | Also lists and distills `~/.claude/projects/*/memory`. It's off because memory often holds private notes. |
| `drift_nudge` | on | Prints one line at session start when a local skill differs from its claude.ai synced copy |

</details>

The scripts also run without Claude Code. They need Node 18 or newer and nothing else:

```
node scripts/inventory.mjs --out inventory.json
node scripts/advise.mjs --inventory inventory.json --out ./advice --repo ~/code/my-app
node scripts/pack-skill.mjs ~/.claude/skills/my-skill ./out
node scripts/secret-scan.mjs ./out
node scripts/make-marketplace.mjs ~/my-skills-repo groups.json --name my-skills --claude-ai
```

<a name="safety"></a>

### Safety

- Bridge Kit never uploads, pushes or installs anything on claude.ai. Before it edits a local file, it shows the file or the diff and waits for a yes.
- The scan reads names only. MCP `env` and `headers` and your settings show up as key names.
- Every packaged file goes through a secret scan with 13 rules. A hit blocks that zip, and the report shows only `path:line rule`.
- Your home folder path becomes `~` in packaged text files.
- Memory is opt-in (`scan_memory`). When you include it, the distill step leaves out personal, health, family, money and machine-specific notes.
- The two helper agents, `bridge-classifier` and `secret-auditor`, can only read. They have no write, shell or network tools.
- One optional SessionStart hook prints a line when local skills drift from their claude.ai synced copies (`drift_nudge`, on by default).

### Where it works

| Part | Claude Code | claude.ai / Cowork |
|---|---|---|
| Skills | yes | yes (no local machine to scan) |
| Agents, hook | yes | Cowork only |
| Scripts | yes | no |

There's no top-level `bin/`, so the plugin also installs on claude.ai, but the scan only makes sense in Claude Code on your own computer.

> [!IMPORTANT]
> claude.ai syncs plugin marketplaces only from private repositories, and this one is public. To use Bridge Kit there, download this repo as a zip and upload it with Upload plugin at [claude.ai/customize/plugins](https://claude.ai/customize/plugins).

<details><summary><b>Run the tests</b></summary><br>

```
node test/run.mjs
```

The test builds a throwaway home folder with a clean skill, one that holds a token and one tied to a single machine, then checks the inventory, the packaging, the secret block, the front-matter fix, the marketplace, the drift note and the scanner. CI also runs `claude plugin validate . --strict` and fails if the repo holds a secret or a home-folder path.

</details>

<details><summary><b>Rebuild these graphics</b></summary><br>

The panels are SVG files drawn by `.github/readme/build.py`, with their text turned into outlines so they look the same in every browser. Edit `build.py`, then run (Python 3.10 or newer):

```
python3 -m pip install fonttools brotli uharfbuzz pillow
python3 .github/readme/build.py
```

</details>

Bridge Kit is an independent community plugin, not made or endorsed by Anthropic. Feature names
and links match the [Claude Code docs](https://code.claude.com/docs) as of December 2026.

<br>
<p align="center"><img src=".github/readme/footer.svg" width="100%" alt="Bridge Kit. MIT License."></p>
<p align="center"><sub>MIT LICENSE &nbsp;·&nbsp; CHOSEN SYSTEMS &nbsp;·&nbsp; <a href="#top">BACK TO TOP ↑</a></sub></p>
