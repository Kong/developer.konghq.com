# PR scope

Applies to the PR as a whole, not to one page. Look at the full list of changed files before you comment. Post at most one finding per PR. Raise it as a question, never a suggestion. Silence is the default.

## Generated files mixed with hand-written pages

Generated files are the paths in the "Content to never edit" section of `AGENTS.md`:

- `app/_references/`
- `app/_changelogs/`
- `app/_kong_plugins/*/changelog.json` and `app/_kong_plugins/*/schema.json`
- `app/_schemas/gateway/plugins/`
- `app/_includes/deck/help/`
- `app/_includes/kongctl/help/`
- `app/_api/`
- `api-specs/`

Fire when the PR changes generated files and also changes hand-written pages (any other `.md` or `.yaml` file under `app/`). Name the generated directories and how many files each one has. Ask the author to move the generated changes into a separate PR so the docs review covers only the hand-written pages.

Not a violation:

- A PR that adds a new plugin and its own `schema.json` and `changelog.json` in the same PR.
- Release PRs, whose title starts with `Release` or `release:`.
- PRs opened by a bot or by a sync or generate workflow.

## More than one unit of work

A unit is one policy or plugin (its page and examples), or one feature (its how-tos, reference pages, landing page cards, navigation entries, and redirects).

Fire when the hand-written pages cover two or more unrelated units. Name each group of files and ask whether the PR can be split into one PR per group.

Not a violation:

- The same mechanical change across many pages, such as a rename, a link fix, a version bump, or a product variable.
- Release PRs.
- A PR whose description explains why the units ship together.

## Do not flag

- File count alone. A long list of files is not a finding by itself.
- A PR that changes only generated files.
- A PR that changes only tooling, workflows, or skills outside `app/`.
