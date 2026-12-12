<a name="top"></a>

<p align="center">
  <img src=".github/readme/hero.svg" width="100%" alt="Bridge Kit. Your local Claude Code setup, packed for claude.ai. Sorts your skills, agents, MCP servers and memory into places claude.ai can load, and checks each file for secrets before you upload it.">
</p>

<h3 align="center">A Claude Code plugin that runs on your computer. Nothing leaves it until you upload it yourself.</h3>

<p align="center">
  <a href="#what-it-does">What it does</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#where-each-piece-goes">Where each piece goes</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#one-run">One run</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#install">Install</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="#safety">Safety</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.1.0-c8281e?style=flat-square&labelColor=12161e" alt="Version 0.1.0">
  <img src="https://img.shields.io/badge/license-MIT-c8281e?style=flat-square&labelColor=12161e" alt="MIT License">
  <img src="https://img.shields.io/badge/node-18%2B-c8281e?style=flat-square&labelColor=12161e&logo=nodedotjs&logoColor=ebebe6" alt="Node 18 or newer">
</p>

<br>

### What it does

Claude Code keeps your skills, agents, settings and MCP servers (add-on tools Claude can call) in a `~/.claude` folder on your computer, where claude.ai Projects (shared workspaces on claude.ai) and cloud sessions (Claude Code running on a remote machine) can't see them. Bridge Kit reads that folder, works out where each piece can live on the claude.ai side, and writes the files you'll upload there. It checks every file for secrets and finishes with an upload checklist. It's for anyone who built a Claude Code setup on their own computer and wants the same tools on claude.ai.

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
| `/bridge-kit:bridge` | The whole run: inventory, sort, build, secret check, `UPLOAD-CHECKLIST.md` |
| `/bridge-kit:inventory` | Lists your setup by name only, with a suggested destination for each item |
| `/bridge-kit:package-skill <folder>` | Turns one skill into a zip that claude.ai's upload accepts |
| `/bridge-kit:make-marketplace` | Turns a git repo of skills into a private plugin marketplace, without copying them |
| `/bridge-kit:distill-memory` | Condenses auto memory into short subject docs for a Project |
| `/bridge-kit:handoff` | Writes this session to `docs/handoffs/<date>-<topic>.md` for a cloud thread to pick up |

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
node scripts/pack-skill.mjs ~/.claude/skills/my-skill ./out
node scripts/secret-scan.mjs ./out
node scripts/make-marketplace.mjs ~/my-skills-repo groups.json --name my-skills
```

<a name="safety"></a>

### Safety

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

<br>
<p align="center"><img src=".github/readme/footer.svg" width="100%" alt="Bridge Kit. MIT License."></p>
<p align="center"><sub>MIT LICENSE &nbsp;·&nbsp; CHOSEN SYSTEMS &nbsp;·&nbsp; <a href="#top">BACK TO TOP ↑</a></sub></p>
