# Repository instructions

## Useful Commands

```bash
make install              # Install all dependencies (mise, gems, yarn, npm)
make run                  # Validate frontmatter, then start Jekyll + Vite dev server
make run-debug            # Same as run but with JEKYLL_LOG_LEVEL=debug
make build                # Production build via exe/build
make clean                # Remove dist/, Jekyll cache, Vite cache
make vale                 # Lint changed .md files against style guide
make kill-ports           # Kills the servers
```

The dev server starts at `http://localhost:8888` (via Netlify CLI); the entry URL is also written to `tmp/dev-url`. A linked git worktree automatically claims its own port offset via `exe/dev-ports` (stored in `.dev-ports`), `PORT_OFFSET=20 make run` pins the ports for one invocation, and `make kill-ports` stops only the current checkout's ports. Point dev-server consumers at a shifted instance with `BASE_URL` (default `http://localhost:8888`), for example `BASE_URL=http://localhost:8908 npm run generate-instruction-files --prefix tools/automated-tests`. To build only a subset of products:

```bash
KONG_PRODUCTS=ai-gateway,gateway make run
```

## Architecture

This is a **Jekyll 4 static site** (source in `app/`) built with:
- **Ruby plugins** (`app/_plugins/`) — 250+ `.rb` files implementing custom Liquid blocks, tags, filters, generators, hooks, and drops
- **Vite + Vue 3 + Tailwind** for frontend assets, compiled via `jekyll-vite`
- **Netlify** for hosting, preview builds, and edge functions

### Key directories

| Path | Purpose |
|------|---------|
| `app/_plugins/blocks/` | Custom Liquid block tags (`{% table %}`, `{% entity_example %}`, etc.) |
| `app/_plugins/generators/` | Page generation from specs and schemas |
| `app/_plugins/tags/` | Custom Liquid tags (`{% how_to_list %}`, `{% plugin %}`, etc.) |
| `app/_plugins/hooks/` | Jekyll lifecycle hooks (post-render HTML processing, page filtering) |
| `app/_kong_plugins/*/` | Plugin documentation (index.md + schema.json + examples/) |
| `app/_how-tos/` | How-to guides collection |
| `app/_gateway_entities/` | Gateway entities documentation collection |
| `app/_references/` | **Auto-generated** — do not edit |
| `app/_data/products/` | Product configs: versions, release dates, topologies, distributions |
| `app/_data/` | Navigation, glossary, series, plugins support matrix, tooltips |
| `tools/` | Build tooling: frontmatter validator, scaffold-plugin, broken-link-checker, automated tests |

### Dev build performance

`jekyll-dev.yml` skips expensive generators by default: plugin schema pages, mesh policy generation, LLM markdown pages, search indices, auto-generated references, and kuma-to-mesh conversion. To build the full site locally, comment out the `skip:` section in `jekyll-dev.yml`.

## Page types and frontmatter

Frontmatter is validated against JSON schemas in `app/_data/schemas/frontmatter/`. `base.json` defines shared fields; each `content_type` has its own schema file (e.g. `how_to.json`, `reference.json`, `landing_page.json`, `plugin.json`, `concept.json`, `policy.json`, `support.json`). Read the relevant schema before adding or modifying frontmatter on any page.

For body formatting standards, see `app/contributing/index.md`.

## Content to never edit

These files are auto-generated from external sources:
- `app/_references/`
- `app/_changelogs/`
- `app/_kong_plugins/*/changelog.json` and `*/schema.json`
- `app/_schemas/gateway/plugins/`
- `app/_includes/deck/help/`
- `app/_includes/kongctl/help/`
- `app/_api/`
- `api-specs/`

## UI steps formatting

When writing UI steps, follow the formats in `docs/ui-steps-standards.md`.

## Liquid blocks inside list steps

A block tag inside a numbered or bulleted step renders its closing `</div>` at column 0. Kramdown then ends the list early: the block and the text after it leave the `<li>`, and the page shows a literal `</div>`.

Set `indent:` to the column where the step text starts. A step whose text starts at column 3 uses `indent: 3`.

Indent the `<!--vale off-->`/`<!--vale on-->` comments around the block to the same column, but keep the Liquid tag lines at column 0. See `app/contributing/index.md`, "Blocks inside numbered lists".

This applies to every block tag in a list step: `{% validation %}`, `{% konnect_api_request %}`, `{% konnect_crd %}`, `{% on_prem_crd %}`, `{% entity_example %}`.

Not needed inside `{% capture %}`, which pairs with the `indent` filter.

## Tags

When adding frontmatter `tags:`, follow the schema in `docs/update-tag-schema.md`.

## Prose style

- Don't use em dashes, en dashes, or dashes as sentence punctuation (e.g. "X — Y"). Rewrite as two sentences, or use a comma, colon, semicolon, or parentheses instead. (Hyphens in compound words like `well-known` or in code/YAML are fine.)
- Don't use positional language like "below" or "above" to refer to other content on the page (e.g. "the table below", "see above"). Content gets reordered, so these references go stale. Use "the following" for content that comes next, or just link/name the section (e.g. "see [Set up an AI Consumer](#set-up-an-ai-consumer)") instead of describing where it sits on the page.

## Tables

Don't use Markdown pipe tables. Use the `{% table %}` block with `columns` and `rows`. See `app/contributing/index.md` for the syntax.

## PR review standards

- Provide GitHub suggestions with actionable code, not vague feedback.
- Comment only when >80% confident an issue exists.
- Do not flag `DECK_`-prefixed variable name differences between prerequisite exports and `entity_examples` blocks — this prefix is auto-appended at render time.
- Do not flag trailing whitespace in Markdown files.

## Before you open a docs PR

If an AI agent writes or revises docs for you, run the product skill for the pages you change. For kong-harnesses docs, use the `kong-harnesses-docs` skill: page inventory before drafting, trim and source check before every push, and small fixes when you answer review comments. See `.claude/skills/human-readme.md` for the other skills.

If you're the agent writing the docs:

- Keep the PR to one unit of work: one policy, one plugin, or one feature (its how-to and the reference pages that go with it). If the work covers more than that, split it into separate PRs.
- Put changes to generated files (the paths in [Content to never edit](#content-to-never-edit)) in their own PR, apart from pages that need a docs review.
- Start from existing pages of the same type, and use product variables (`{{site.*}}`) instead of product names.
- Write for someone who doesn't work on the feature. Tell the reader what to use and what it does.
- Before the PR opens, hand the diff back to the person you're working with. Tell them what you tested and what you didn't. They read every changed page, test the steps, and write the PR description. Don't write the description yourself.

## Shared skills

The shared skills live in `.claude/skills/`. Codex discovers them through the links in `.agents/skills/`. When a skill names a Claude tool, use the equivalent tool in your session, and keep the skill's workflow requirements.
