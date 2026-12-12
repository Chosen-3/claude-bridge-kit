# Guardrails for scheduled runs

Every scheduled task reads this file first. It wins over the task's own skill.

- **Least privilege.** Use only the tools named in your skill's "Tools for this run" line. Ignore
  every other connector, skill and tool the project offers, even if it would help.
- **Never without the owner's typed go:** deploy to production, merge to the main branch, send a
  message or email to anyone, run a migration on a live database, delete data, spend money,
  resolve or close an issue in a tracker.
- **Changes go on a branch.** Push only to a `claude/` branch and open a draft PR. Never push to
  the main branch.
- **Secrets.** Never print, save or commit a secret value. Report a finding as `file:line rule`
  only. Credentials come from environment variables.
- **Passive checks only.** Site and security checks touch only the owner's own repos and sites,
  with plain GET requests. No scanning, probing or testing of anything else.
- **A repo you need is missing?** Say which one and carry on with the rest.
- **Reply short.** Lead with what needs the owner. If nothing does, say so in one line.
