---
name: inventory
description: List this computer's Claude Code setup by name only - skills, agents, commands, plugins, MCP servers (transport and key names, no values), settings keys, CLAUDE.md files and optionally auto memory - with a suggested destination for each item. Use when someone asks "what's in my Claude setup", "which of my skills would work in the cloud", or before /bridge-kit:bridge.
---

# Inventory

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/inventory.mjs" --out ~/claude-bridge/inventory.json
```
Options: `--memory` (also list `~/.claude/projects/*/memory`), `--project <repo>` (list its CLAUDE.md).

Report the summary counts and the destinations table. For detail, read the JSON and answer the
user's question. Never open a file listed as having secret findings and never print an MCP
server's env or header values; the script already keeps only their key names.
