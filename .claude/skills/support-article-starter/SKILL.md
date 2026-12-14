---
name: support-article-starter
description: >
  Write a new Kong support (KB) article in app/_support/ on developer.konghq.com with a
  support engineer, from a ticket, a Slack thread, a case summary, or rough notes. Use when
  someone on the support team asks to write, create, draft, or start a support article, KB
  article, or troubleshooting article, or pastes case notes and asks to turn them into one.
  Asks only for the facts it can't find in the source, picks the article shape
  (troubleshooting or how-to), writes valid frontmatter with the required tldr, writes the
  body to the repo's style rules, then checks that the page validates, passes Vale, and
  renders. Not for security advisories (app/_support/security/), and not for cleaning up an
  article that already exists.
---

# support-article-starter

You write one support article with a support engineer. The engineer knows the product
problem. You know the repo's rules. The result must pass the frontmatter validator, pass
Vale, and render at `/support/<slug>/`.

Read `references/article-templates.md` before you write the file. It has the two article
shapes and the frontmatter block.

## Ground rules

- **Use only facts the engineer gives you.** Error text, config keys, versions, commands,
  and causes come from the source material or from the engineer. If a fact is missing, ask.
  Never fill a gap with a guess that looks plausible. A wrong fix in a KB article is worse
  than no article.
- **Keep technical strings exactly as given.** Config keys, commands, file paths, error
  messages, and version numbers stay character for character.
- **No customer data.** Remove customer names, hostnames, IP addresses, tokens, license
  keys, emails, and case numbers. Use placeholders such as `example.com`, `my-service`, or
  `<your-token>`. If you are not sure a value is safe, ask.
- **Not for security advisories.** If the article is about a CVE or a security advisory,
  stop and tell the engineer that advisories go in `app/_support/security/` and use a
  different review path.

## Step 1: Gather the facts

Read whatever the engineer gives you. Then ask, in one message, only for what is still
missing from this list:

1. The problem or task, in one or two sentences. For an error, the exact error text or log
   line.
2. Why it happens (the cause), if it is a troubleshooting article.
3. The fix or the steps, with the exact commands or config.
4. How to confirm the fix worked, if the engineer knows.
5. The product: Kong Gateway, Kong Ingress Controller, Kong Mesh, AI Gateway, Konnect, and
   so on.
6. Where it applies: self-managed (on-prem), Konnect, or both.
7. The versions it applies to, if the fix depends on a version.

Do not ask for anything you can read from the source. Do ask when the source is ambiguous
or contradicts itself, for example when the notes describe one setup and the fix another.

Map deployment words to `works_on`: self-managed, self-hosted, on-prem, Kubernetes, Helm,
or Docker installs are `on-prem`. Konnect, Konnect data planes, Dedicated Cloud Gateways,
and serverless gateways are `konnect`. If the engineer does not know, ask.

## Step 2: Check that the versions are supported

If the article names a product version, look up that release in the product's file in
`app/_data/products/` (for example, `gateway.yml` under `releases:`). A release with
`sunset: true`, or with an `eol` date that has passed, is out of support.

Do not write an article that only applies to out-of-support versions. Tell the engineer
which version is out of support and stop. If the article applies to both supported and
unsupported versions, write it for the supported ones only.

## Step 3: Pick the shape and the filename

Pick one shape. See `references/article-templates.md` for both.

- **Troubleshooting**: something fails or behaves wrong. Sections: `## Problem`,
  `## Cause`, `## Solution`, and optional `## Validation`. If the cause is unknown, drop
  `## Cause`. Do not invent one.
- **How-to**: the reader wants to do a task and nothing is broken. Sections:
  `## Overview`, `## Steps`, and optional `## Validation`.

The filename is the URL slug. The page publishes at `/support/<filename-without-.md>/`.

- Lowercase kebab-case, for example `admin-api-returns-413-on-large-config.md`. Base it on
  the title.
- Keep underscores that are part of a real identifier, such as `pg_max_concurrent_queries`.
- No spaces, capitals, question marks, or other punctuation.
- Put the file directly in `app/_support/`, never in `app/_support/security/`.
- Make sure no file with that name exists yet. If a similar article exists, show it to the
  engineer and ask whether to update that one instead.

## Step 4: Write the frontmatter

The schema is `app/_data/schemas/frontmatter/support.json` (it extends `base.json`).
Required: `content_type`, `title`, `products`, and `tldr` with both `q` and `a`.

- `content_type: support`. Always.
- `title`: a sentence-case noun phrase, never a question. The question goes in `tldr.q`.
  For an error, keep the searchable error string and add when it happens:
  `"Configuration does not fit in LMDB database" error when pushing config to data planes`.
  Capitalize only the first word, product names, entity names (Service, Route, Consumer,
  Plugin, Upstream), plugin names, and acronyms.
- `description`: one sentence that says what goes wrong (or what the reader does) and the
  fix. Never "This article", "This page", or "Learn how".
- `products`: one or more slugs. Valid values are the filenames in `app/_data/products/`
  without `.yml` (for example `gateway`, `kic`, `mesh`, `ai-gateway`, `konnect`,
  `operator`).
- `works_on`: `on-prem`, `konnect`, or both. Include it whenever `products` includes
  `gateway`.
- `min_version`: only when the fix needs a specific version or later, for example
  `gateway: '3.10'`. Quote the value. Leave it out if the engineer is not sure. The
  article verifier tests against this version when it is set, and against the newest LTS
  when it is not.
- `related_resources`: only real pages the reader needs. Each `url` is root-relative
  (`/plugins/rate-limiting/`), never `https://developer.konghq.com/...` or
  `docs.konghq.com`. Leave the key out if there are no links. Never leave placeholder
  paths.
- `tldr.q`: the question a reader types into search. Troubleshooting starts with "Why" or
  "What". How-to starts with "How do I".
- `tldr.a`: two to five sentences, written as `a: |`. Give the cause and the fix, or the
  key steps. An experienced reader must be able to act on it without reading the page.

Frontmatter text is linted by Vale too (`title`, `description`, `tldr`, and
`related_resources` `text`). In those fields:

- Wrap config keys, env vars, file names, and error strings in backticks.
- Use product name variables, such as `{{site.base_gateway}}` for Kong Gateway. The full
  list is in `.github/styles/base/Kongterms.yml`.
- Quote any value that starts with a backtick, `{`, `[`, `*`, `&`, `!`, `|`, `>`, `%`, or
  `@`, or that contains `: ` (colon and space). An unquoted `{{site.*}}` at the start of a
  value breaks the YAML and the build. Use double quotes. If the value itself contains
  double quotes (an error string, for example), use single quotes around the whole value
  instead.

## Step 5: Write the body

Write the prose yourself from the engineer's facts. Follow these rules. They come from
`AGENTS.md`, `.ksai/review-rules/`, and `.github/styles/`, and they catch most review
comments.

Structure:

- Start the body with the first `##` section. No H1, and no intro above it.
- Headings are sentence case and contain no backticks. Backticks in headings break the
  side navigation.
- The first sentence under a heading names its subject. Do not start with "This" or "It".
- Put steps in a numbered list. Indent a code block or paragraph that belongs to a step by
  three spaces so it stays in the step.
- No `## FAQ` section. Extra questions go in a `faqs:` frontmatter list (`q:` and `a: |`).

Code:

- Give every code block a language: `bash`, `yaml`, `json`, `sql`, `lua`, and so on.
- Do not put `$ ` in front of commands.
- A block that only shows output (a response, a log, an error) gets `{:.no-copy-code}` on
  the line right after the closing fence.
- **Liquid breaks the page.** The site runs every page through Liquid. Any `{{` or `{%`
  inside a code block or inline code (Helm templates, Go templates, Postman variables,
  Nunjucks) must be wrapped in `{% raw %}` and `{% endraw %}`. If you do not wrap it, the
  text disappears or the build fails. For inline code, put the tags around the expression:
  `{% raw %}{{ .Values.image }}{% endraw %}`. For a fenced block with many expressions,
  put `{% raw %}` on the line before the opening fence and `{% endraw %}` on the line after
  the closing fence. Both render. See `references/article-templates.md`.
- Use placeholders for values the reader must change, and say so before the block. Write
  placeholders as `<your-token>` or `${KONG_ADMIN_TOKEN}`. Never use `{{token}}`: Liquid
  eats it, and the article verifier cannot tell it is a placeholder.
- Tag commands the reader runs as `bash` and config as `yaml` or `json`. Tag output as
  `text`. The support article verifier uses the tag to decide what to run and what to
  compare.

Accuracy (these match the SME accuracy rubric that support article reviews use):

- Plugin config field names must match the plugin schema exactly. Check them in
  `app/_schemas/gateway/plugins/<version>/<Plugin>.json` (PascalCase, for example
  `FileLog.json`). Snake case versus kebab case
  (`custom_fields_by_lua` versus `custom-fields-by-lua`) is the most common error.
- Admin API calls must use an endpoint and method that exist in
  `api-specs/gateway/admin-ee/<version>/openapi.yaml`.
- Use the right format for the context: `KONG_NGINX_WORKER_PROCESSES=2` in a shell, and
  `KONG_NGINX_WORKER_PROCESSES: "2"` in YAML.
- No stub values, such as an empty `KONG_SSL_CERT=` or `xxx`. Use a real example value or
  a placeholder.
- Use the same identifier everywhere: title, tldr, body, and quoted output. If the body
  uses `config.client_secret`, the tldr must not say `config.secret`.
- Show every prerequisite. If a step uses a Service, Route, Consumer, or plugin that the
  reader might not have, add a step that creates it or say what must exist first.
- Include a `## Validation` section whenever the reader can check the result with a
  command or a request. Leave it out only when there is no practical check.

Prose:

- Short sentences, active voice, American spelling. Address the reader as "you".
- Use product name variables in prose, as in the frontmatter.
- No em dashes, en dashes, or dashes as punctuation. Use a period, comma, colon, or
  parentheses.
- No positional words such as "below", "above", or "as follows". Say "the following" or
  name the section.
- No "currently", "today", "now", or "new". State the version instead.
- No "simply", "just", "easily", "obviously", "seamless", "powerful", or "robust".
- "we recommend", not "Kong recommends". Give the reason.
- "For example", not "e.g.".
- A lead-in before a code block names what the block does: "Set the worker count in
  `kong.conf`:", not "Run the following:".
- Tables use the `{% table %}` block, never Markdown pipe tables. See
  `references/article-templates.md`.
- Callouts are a blockquote with `{:.info}`, `{:.warning}`, or `{:.danger}` on the line
  before it. Never `{:.note}` or `{:.important}`.

Links:

- Link to developer.konghq.com pages with root-relative paths: `/gateway/configuration/`.
  Open the file in `app/` (or check the permalink) to make sure the page exists. Never
  guess a path from the old docs.konghq.com URL.
- Link the first mention of a plugin, entity, or config parameter that has a reference
  page.
- Never link to `support.konghq.com/support/s/` or `github.com/Kong/kong-ee`. Readers
  cannot open them.
- External links (vendor docs, RFCs) stay absolute.

## Step 6: Check that it validates and renders

Run each check. Fix what fails and run it again. Do not tell the engineer the article is
done until every check passes.

1. Frontmatter schema:

   ```bash
   make validate-frontmatters
   ```

   If `tools/frontmatter-validator/node_modules` is missing, run
   `npm --prefix tools/frontmatter-validator install` first.

2. Vale on the body:

   ```bash
   vale app/_support/<slug>.md
   ```

3. Vale on the frontmatter, the same way CI does it. CI runs
   `tools/vale-frontmatter/index.js`, which rewrites every `.md` file in a directory in
   place. Run it on a copy in its own directory, never on `app/`. The tool takes a
   directory path relative to the repo root:

   ```bash
   mkdir -p tmp/vale-fm
   cp app/_support/<slug>.md tmp/vale-fm/
   (cd tools/vale-frontmatter && npm ci --silent && node index.js tmp/vale-fm)
   vale tmp/vale-fm/<slug>.md
   rm -rf tmp/vale-fm
   ```

   If a real product word fails the spell check, add it to
   `.github/styles/base/Dictionary.txt` with the exact casing used in the article.

4. Render the page. If the dev server is not running, start it with `make run` (run
   `make install` first on a new machine). Open `http://localhost:8888/support/<slug>/`
   and make sure that:
   - The tldr box shows the question and the answer.
   - Every code block shows its full content. Missing `{{ }}` text means a `{% raw %}`
     wrap is missing.
   - Tables and callouts render as tables and callouts, not as raw text.
   - Every link opens a page. A 404 means the path is wrong.

   If the engineer cannot run the dev server, say so in the handoff. The Netlify deploy
   preview on the PR renders the same page.

5. Review the article against `.ksai/review-rules/support.md`. KSAI uses these rules on the
   PR. Fix every "Always flag" item. Answer every "Raise as a question" item with the
   engineer, or list it in the handoff.

## Step 7: Hand off

Give the engineer:

- The file path and the page URL.
- A short list of anything you could not confirm, such as a version range, a command you
  did not run, or a link you could not check. Ask the engineer to run any untested command
  before the PR is merged.
- The next step: create a branch, commit the file, and open a PR. A PR that changes
  `app/_support/` asks `@Kong/support-kb-reviewers` for a review and adds the PR to the
  Needs Review column of the Support KB board automatically.

Commit or open the PR only when the engineer asks.
