---
name: package-skill
description: Turn one local Claude Code skill folder into a zip that claude.ai's skill upload accepts - moves unsupported front-matter keys under metadata, replaces the home path with ~, blocks the zip if a secret is found, and prints the upload link. Use when someone says "upload this skill to claude.ai", "package a skill", or a skill drifted from its synced copy.
---

# Package a skill

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/pack-skill.mjs" <skill-folder> ~/claude-bridge/skills
```
Accepts a folder path or `~/.claude/skills/<name>`.

- Exit 0: tell the user the zip path, the keys moved under `metadata`, and how many files had the
  home path replaced. Upload at https://claude.ai/customize/skills (Add → Upload skill). If a
  skill of that name exists there, replace it.
- Exit 1: secrets found. List `path:line rule` only, never the value, and stop. The user removes
  the secret (and rotates it if it was ever shared), then runs this again.
- If the skill calls local tools (absolute Windows paths, localhost ports, desktop apps), say it
  will upload but won't work in cloud threads, and suggest a Remote Control thread instead.
