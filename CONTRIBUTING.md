# Contributing

Thanks for helping. Bridge Kit is small on purpose, so a short issue before a big change saves
everyone time.

## Before you open a pull request

```
node test/run.mjs                     # end-to-end tests, no network
claude plugin validate . --strict     # manifest, skills, agents, hook
node scripts/secret-scan.mjs .        # must report 0 findings
```

CI runs the same three on every pull request, and CodeQL scans the scripts and workflows.

## Rules the code keeps

- Node 18 or newer, no npm dependencies. Scripts live in `scripts/`, never in a top-level `bin/`, so the plugin still installs on claude.ai.
- Nothing personal in the repo: no real names, emails, home-folder paths, hostnames or keys. Test fixtures use made-up values.
- Skill front matter uses only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`, and no description contains `<` or `>`. claude.ai refuses a whole plugin over one bad skill.
- Agents stay read-only. A new tool, hook or network call needs a line in the README's Safety section.
- Workflow actions are pinned to a full commit SHA with the version in a comment. Dependabot proposes updates.

## Releases

Bump `version` in `.claude-plugin/plugin.json`, add a `CHANGELOG.md` entry, merge, then push a
tag that matches (`v0.2.1`). The release workflow refuses a tag that doesn't match.
