# Security

## Report a problem

Please don't open a public issue for a security problem. Use
[Report a vulnerability](https://github.com/Chosen-3/claude-bridge-kit/security/advisories/new)
instead, which reaches the maintainer privately. You should hear back within 7 days.

Worth reporting: a secret that gets past `scripts/secret-scan.mjs` into a zip or a draft, a
path that leaks a user's home folder or private notes, a script that writes outside the folder
you gave it, or an agent or hook that gets more access than the README says.

## What Bridge Kit does with your files

- It runs on your computer and makes no network calls. It never uploads, pushes or installs anything; you do those steps yourself from the checklist it writes.
- It reads settings and MCP config by key name only. Values of `env` and `headers` are never copied.
- Every file it writes is scanned for secrets. A hit blocks that file and the report shows `path:line rule`, never the value.
- The two helper agents can only read. The one hook prints a line at session start and changes nothing.

## Verify a release

Each release has a zip and a `.sha256` file built by
[`.github/workflows/release.yml`](.github/workflows/release.yml) from the tagged commit.

```
sha256sum -c claude-bridge-kit-<version>.zip.sha256
```

On Windows PowerShell, compare the output of
`Get-FileHash claude-bridge-kit-<version>.zip -Algorithm SHA256` with the file.

## Supported versions

Only the latest release gets fixes.
