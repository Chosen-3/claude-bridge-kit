# Changelog

## 0.2.0 (2026-12-12)
- New `/bridge-kit:advise`: scans your setup and named repos, explains how Projects help in plain words, writes drafts (project instructions, memory layout, scheduled tasks with least-privilege tool lines and shared guardrails, skill bundles, routing) and a claude.ai checklist, flags gaps, then sets up one confirmed step at a time.
- New `scripts/advise.mjs` and `templates/advisor/GUARDRAILS.md`. Every draft is secret-scanned; a hit fails the run.
- `inventory.mjs` records `<` or `>` in skill descriptions; `make-marketplace.mjs` warns on skills claude.ai would refuse (`--claude-ai` makes it an error).
- `pack-skill.mjs` refuses descriptions with `<` or `>`.

## 0.1.0 (2026-12-12)
- First release: `bridge`, `inventory`, `package-skill`, `make-marketplace`, `distill-memory`, `handoff` skills.
- `bridge-classifier` and `secret-auditor` read-only agents.
- Scripts: inventory, pack-skill (with a dependency-free zip writer), sanitize-frontmatter, secret-scan, make-marketplace, drift-nudge.
- SessionStart drift note (option `drift_nudge`).
