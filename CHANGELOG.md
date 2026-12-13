# Changelog

## 0.2.1 (2026-12-12)
- Repo secret scan reads only files git would publish (tracked, or untracked and not ignored), so ignored `.env` files, browser profiles and caches no longer count as leaks. It runs git with `core.fsmonitor` off, so a scanned repo's config can't make it run a program, and without inherited `GIT_DIR`-style variables, which could point it at another repo.
- A locked, unreadable or vanished file or folder no longer crashes `/bridge-kit:advise` (seen on a live Chrome profile on Windows: EBUSY). The advice lists it as not scanned, and the `secret-scan.mjs` command prints it and exits 1, since an unread file is not a clean one.
- `inventory.mjs` suggests `claude-ai-marketplace` for a skill over 30 MB (it said `plugin`, which is not one of the nine destinations).
- Repo hardening: SECURITY.md (private vulnerability reports, release checksums), CONTRIBUTING.md, CODEOWNERS, Dependabot for workflow actions, CodeQL.
- Workflows pin every action to a commit SHA, run with read-only tokens and no stored credentials, and pin the Claude Code version used for validation (its install script still runs: it fetches the native binary).
- New release workflow: a `v*` tag that matches plugin.json builds a zip of the tagged commit plus its SHA-256 and attaches both to a GitHub release.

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
