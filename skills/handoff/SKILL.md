---
name: handoff
description: Write the current session's state to a handoff file in the repo (docs/handoffs/YYYY-MM-DD-topic.md) so a claude.ai project thread or cloud session can pick the work up - goal, done, next steps, open decisions, files and branches - without the local transcript. Use when someone says "handoff", "write a handoff", "continue this in the cloud" or "pass this to the project".
---

# Handoff to the repo

Cloud threads can't read local transcripts. A committed file is the bridge.

1. File: `docs/handoffs/<YYYY-MM-DD>-<kebab-topic>.md` in the current repo (create the folder).
   If the repo has its own handoff template or command, use that instead.
2. Sections, short and concrete:
   - **Goal** (one sentence) and **State** (done / in progress / blocked)
   - **Done** (what changed, with paths, commits, PR links)
   - **Next** (numbered steps a fresh session can run without asking)
   - **Decisions needed** (who decides, options)
   - **Facts a newcomer would get wrong** (gotchas found this session)
   - **Runs where**: cloud, or local only (and why: GPU, desktop app, LAN, local MCP)
3. No secrets, no personal details, no absolute home paths (write `~`).
4. Commit on the current branch (never the default branch) and push. Give the user the file's
   GitHub URL to paste into the project thread.
