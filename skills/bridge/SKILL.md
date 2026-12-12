---
name: bridge
description: Package this computer's Claude Code setup for claude.ai Projects in one run - scan skills, agents, commands, plugins, MCP servers, settings and CLAUDE.md files, sort each into where it belongs (claude.ai skill, repo .claude folder, plugin marketplace, connector, or keep local), build skill zips and drafts, secret-check everything, and stop at an upload checklist for review. Use when someone says "bridge my setup", "move my skills to claude.ai", "make my local setup work in Projects or cloud sessions".
---

# Bridge my setup

Runs on the user's own computer. Writes only under the kit folder; never uploads, pushes or
installs anything itself. Reads names, not secret values.

Kit folder: `${user_config.output_dir}` plus today's date, e.g. `~/claude-bridge/2026-12-12/`.

## 1. Inventory
```
node "${CLAUDE_PLUGIN_ROOT}/scripts/inventory.mjs" --out <kit>/inventory.json [--memory] [--project <repo> ...]
```
Add `--memory` only if `${user_config.scan_memory}` is true or the user asks. Add `--project` for
each repo the user names (to list its CLAUDE.md).

## 2. Sort
Give `<kit>/inventory.json` to the `bridge-classifier` agent. It returns one destination and a
one-line reason per item. Destinations:

| Destination | Means |
|---|---|
| `claude-ai-skill` | Upload the zip at claude.ai → Customize → Skills. Syncs down to every CLI. |
| `claude-ai-marketplace` | A group of skills/agents: list them in a GitHub plugin marketplace (`/bridge-kit:make-marketplace`) and add it at claude.ai → Customize → Plugins. |
| `repo-claude` | Commit to the project repo's `.claude/` (agents, commands, project skills, CLAUDE.md). Cloud threads load these from the clone. |
| `connector` | A remote (http/sse) MCP server: add it at claude.ai → Customize → Connectors, or `claude mcp add --web`. |
| `keep-local` | Needs this machine (stdio MCP, GPU, desktop apps, LAN, Windows paths). Run that work in a Remote Control thread on this computer. |
| `environment-setup-script` | User CLAUDE.md and CLIs: the cloud environment's setup script writes them. |
| `ci-or-environment` | Hooks and permissions don't run in cloud threads: turn guardrails into CI checks; env var names become environment variables (values entered by the user). |
| `project-memory` | Distill with `/bridge-kit:distill-memory`. |
| `already-on-claude-ai` | Synced copy exists; nothing to do unless it drifted. |

## 3. Build
- Each `claude-ai-skill`: `node "${CLAUDE_PLUGIN_ROOT}/scripts/pack-skill.mjs" <skill-dir> <kit>/skills`.
  A skill with secret findings gets no zip; list it under "Blocked" by path:line only.
- `repo-claude` items: copy into `<kit>/repo-claude/` keeping `agents/`, `commands/`, `skills/` layout.
- `connector` items: write `<kit>/connectors.md` with name, URL host and the auth it needs (key names only).
- `keep-local` items: `<kit>/keep-local.md`, one line each with why.
- Draft `<kit>/project-instructions.md` from `${CLAUDE_PLUGIN_ROOT}/templates/project-instructions.md`.
- Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/secret-scan.mjs" <kit>` and give the result to the
  `secret-auditor` agent. Remove anything it flags before going on.

## 4. Stop for review
Write `<kit>/UPLOAD-CHECKLIST.md` from `${CLAUDE_PLUGIN_ROOT}/templates/UPLOAD-CHECKLIST.md`,
filled in, with deep links. Show the user the counts per destination and the Blocked list, then
stop. Wait for the user to say go before anything leaves this computer, and even then only tell
them what to click: uploads happen in their browser.
