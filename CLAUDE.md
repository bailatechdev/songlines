## Agent skills

This repo uses [Matt Pocock's engineering skills](https://github.com/mattpocock/skills) (`mattpocock-skills` Claude Code plugin) for the idea → issue → spec → implement → review → ship flow: `/grill-me`, `/to-spec`, `/to-tickets`, `/implement` (drives `/tdd`), `/code-review`.

### Issue tracker

Issues and specs live as GitHub issues on `bailatechdev/songlines`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), unchanged from upstream. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `CONTEXT.md` + `docs/adr/` at the repo root (created lazily as decisions accumulate). See `docs/agents/domain.md`.
