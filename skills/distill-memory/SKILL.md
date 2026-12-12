---
name: distill-memory
description: Distill Claude Code auto memory (~/.claude/projects/*/memory) into a few short subject documents for a claude.ai Project's memory, dropping private, machine-specific and stale notes. Use when someone says "move my memory to the project", "distill my memory", or after /bridge-kit:bridge sorted memory items.
---

# Distill memory

Local auto memory and a claude.ai Project's memory never sync. This makes a reviewed copy.

1. Ask which project folder(s) under `~/.claude/projects/` to use if the user didn't say.
2. Read its `memory/*.md` files. Group facts by subject (one subject per output doc: a system, a
   client, a workflow, preferences).
3. Write each subject to `<kit>/memory/<subject>.md` using
   `${CLAUDE_PLUGIN_ROOT}/templates/memory-doc.md`: front matter `name` and a one-line
   `description` under 80 characters, body under 4 KB, one dated line per fact with its source.
4. Leave out: secrets, tokens, account or ID numbers, health, family, legal or money details,
   other people's private information, absolute paths and machine names, and anything only
   true for one past session. When unsure, leave it out and list it under "Held back" by file and
   topic only.
5. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/secret-scan.mjs" <kit>/memory`.
6. Show the user the doc list and the Held back list. They add the docs to the Project themselves
   (or paste them to a project thread and ask it to save them).
