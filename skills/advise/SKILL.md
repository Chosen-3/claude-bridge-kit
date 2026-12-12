---
name: advise
description: Setup advisor for claude.ai Projects - scans this computer's Claude Code setup and the repos the user names, explains in plain words how Projects, memory, scheduled tasks, skills and connectors would help them, writes tailored drafts (project instructions, memory layout, scheduled tasks with least-privilege tool lines and guardrails, skill bundles, cloud or local routing) and lists gaps such as leaked secrets or broken config, then walks setup step by step with a yes before every local change. Use when someone asks "how should I use Projects", "set up Claude Projects for me", "review my Claude setup", "suggest scheduled tasks or skills for my repos".
---

# Advise and set up

Runs on the user's own computer in Claude Code. Reads names and shapes, never secret values.
Writes only inside the kit folder until the user says yes to a specific change. Never uploads,
pushes, installs, creates scheduled tasks or changes claude.ai settings itself: those steps
become a checklist for the user to click.

Talk like a patient teacher. Short sentences, one idea each, and define every term the first time
in a few words (for example "front matter: the settings block at the top of SKILL.md").

Kit folder: `${user_config.output_dir}` plus today's date and `/advice`, e.g. `~/claude-bridge/2026-12-12/advice/`.

## 1. Ask two things, then scan
Ask which repos (folders) they work in most, and what they mostly use Claude for. Take "skip" as
an answer. Then run:
```
node "${CLAUDE_PLUGIN_ROOT}/scripts/inventory.mjs" --out <kit>/inventory.json
node "${CLAUDE_PLUGIN_ROOT}/scripts/advise.mjs" --inventory <kit>/inventory.json --out <kit> --repo <dir> [--repo <dir> ...] [--project-name "<name>"]
```
`advise.mjs` exits 1 if secret-shaped text reached a draft. Then stop, show the `leaks` lines
(path:line only) and fix the source before going on.

## 2. Explain and suggest
Read `<kit>/ADVICE.md` and tell the user, in this order and in under 25 lines:
1. What a Project would change for them (the first section of ADVICE.md), tied to what you found.
2. "Fix first" items, highest first. A secret finding always comes first, with the advice to
   rotate it, never with the value.
3. The two or three scheduled tasks that would save them the most time, and why.
4. What must stay on this computer and what can run in the cloud.
Use what they told you in step 1 to adjust: drop a suggestion that doesn't fit their work, and
edit the drafts to match. The drafts are a start, not a verdict.

## 3. Set up, one confirmed step at a time
Go through the list below in order. For each step, say what will change and where, show the
draft or the diff, and wait for a clear yes. A no or silence skips it. Re-run
`node "${CLAUDE_PLUGIN_ROOT}/scripts/secret-scan.mjs" <file>` on anything right before you write it
outside the kit folder.

Local changes (only with a yes each):
- Add `.env*` to a repo's `.gitignore` when the report flagged it.
- Copy `drafts/scheduled/GUARDRAILS.md` to `<repo>/ops/scheduled/GUARDRAILS.md` and each task in
  `drafts/scheduled/<id>/SKILL.md` to `<repo>/.claude/skills/<id>/SKILL.md`, on a new git branch.
  Suggest a commit; push and PR only if they say so.
- Fix a skill that claude.ai would refuse (keys outside name, description, license,
  compatibility, metadata, allowed-tools; `<` or `>` in the description). Show the diff first;
  moving a Claude Code-only key such as `disable-model-invocation` changes how the skill behaves.
- Build skill zips or a marketplace: hand over to `/bridge-kit:bridge` or
  `/bridge-kit:make-marketplace` with `drafts/bundles/groups.json`.
- A repo without CLAUDE.md: offer `/init` in that repo.

claude.ai steps (theirs to click): walk them through `<kit>/SETUP-CHECKLIST.md` one item at a
time, giving the link and what they should see. Scheduled tasks are created by asking in the
Project chat with the wording in `drafts/scheduled/TASKS.md`.

## 4. Finish
Say what changed (files and branches), what is still on their checklist, and the one next step.
Suggest running `/bridge-kit:advise` again in a month.

## Rules
- Nothing personal leaves the computer: names of people, health, family, money and client details
  never go into a draft. If the scan surfaces them, leave them out.
- Never ask for, print or store a credential. Values are typed by the user into claude.ai or the
  cloud environment directly.
- Don't promise features. If unsure whether claude.ai offers something now, say so and point to
  https://code.claude.com/docs.
