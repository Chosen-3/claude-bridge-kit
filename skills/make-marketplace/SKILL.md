---
name: make-marketplace
description: Turn a git repo of skills (such as a backup of ~/.claude/skills) into a private plugin marketplace that claude.ai can install, by grouping skill folders into plugins listed in place with no copies. Use when someone says "bundle my skills", "make a marketplace from my skills repo", or has too many skills to upload one by one.
---

# Make a marketplace from a skills repo

1. Ask for the repo folder and how to group skills (by kind of work is best: e.g. web craft,
   ops, research). Leave out personal, household and machine-only skills (local paths, desktop
   apps, GPU), and skills already on claude.ai through another plugin.
2. Write `groups.json`:
   `{ "my-web": { "description": "...", "skills": ["folder-a", "folder-b"] }, ... }`
3. Preview, then write:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/make-marketplace.mjs" <repo> groups.json --name <unique-name> --owner "<name>"
   node "${CLAUDE_PLUGIN_ROOT}/scripts/make-marketplace.mjs" <repo> groups.json --name <unique-name> --owner "<name>" --write
   claude plugin validate <repo>
   node "${CLAUDE_PLUGIN_ROOT}/scripts/secret-scan.mjs" <each listed folder>
   ```
4. Plugin names must not start with `claude-` or `anthropic-`. The repo root must not have `bin/`.
5. The user commits on a branch, merges, then adds the repo at
   https://claude.ai/customize/plugins → Add marketplace (`owner/repo`; private GitHub repos work).
   Installed plugins reach claude.ai, Cowork and cloud project threads, and sync down to every CLI.
6. Mention: on a machine that already has these skills locally they will appear twice
   (`skill` and `plugin:skill`).
