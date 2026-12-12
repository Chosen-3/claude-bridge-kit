# Upload checklist (generated {{date}})

Nothing has left this computer. Work down the list in your browser; tick as you go.

## 1. Skills → claude.ai ({{skill_count}})
Open https://claude.ai/customize/skills → Add → Upload skill, once per zip in `skills/`.
{{skill_list}}

Blocked (secret found, no zip made; fix and rerun /bridge-kit:package-skill):
{{blocked_list}}

## 2. Plugin marketplace ({{marketplace_count}} groups)
Commit the marketplace (see /bridge-kit:make-marketplace), then https://claude.ai/customize/plugins → Add marketplace → `owner/repo`.

## 3. Repo `.claude/` ({{repo_count}})
Copy `repo-claude/` into the project repo's `.claude/`, commit on a branch, open a PR.

## 4. Connectors ({{connector_count}})
https://claude.ai/customize/connectors → Add custom connector, one per row in `connectors.md`.
Enter credentials in the connector dialog only.

## 5. Cloud environment
Environment settings at https://claude.ai/code → your environment:
- Setup script: write your personal `~/.claude/CLAUDE.md` and install CLIs.
- Environment variables (names in `inventory.json` settings items; enter values there, never in a file).

## 6. Project
- Paste `project-instructions.md` into the Project's instructions.
- Add `memory/*.md` (if you ran /bridge-kit:distill-memory).

## 7. Stays local ({{local_count}})
See `keep-local.md`. Run that work in a project thread on this computer via Remote Control.
