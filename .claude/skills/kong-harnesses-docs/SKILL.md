---
name: kong-harnesses-docs
description: >
  Write, extend, or revise kong-harnesses documentation on developer.konghq.com,
  and answer review comments on a kong-harnesses docs PR. Use for any work on
  pages under app/kong-harnesses/, app/_how-tos/kong-harnesses/, or
  app/_includes/kong-harnesses/, on the kong-harnesses landing page or index, or
  on AI Gateway how-tos that set up Claude Code or other agent CLIs with
  kong-harnesses. Also use when someone says "document this kong-harnesses
  feature", "add a kong-harnesses how-to", "write the docs for the new
  kong-harnesses command", or "fix the review comments on my kong-harnesses PR".
  Runs a page inventory, drafts against the approved page shapes, trims and
  source-checks the draft before every push, and keeps review fixes small.
---

# kong-harnesses docs

This skill is for the kong-harnesses team. It exists because the first round of
kong-harnesses docs (PR #8158 and its 18 sub-PRs) needed many review rounds. The
writers cut most pages by a third to two thirds, merged and split pages, and
turned how-tos into references. Most of that work came from five problems:

1. Pages grew during review, because each review comment was answered by adding text.
2. Pages listed implementation detail that changes nothing the reader does.
3. A page had the wrong type, or the page set had too many or too few pages.
4. Pages missed repo conventions, such as the shared tool prereq.
5. Pages did not say what the core thing is before they used it.

Follow the four stages in order. Do not skip a stage because the change looks small.

## Before you start

Read these files:
- `references/page-shapes.md`: the approved shapes and conventions for each page type.
- `references/trim-and-sources.md`: the trim test and the source rules.
- `references/review-response.md`: how to answer review comments.
- `app/contributing/style-guide.md` and `docs/ui-steps-standards.md`.

Work from the branch that holds the current kong-harnesses docs. Until it merges to
`main`, that is `release/kong-harnesses` or the release branch that the docs team
names. Base your PR on that branch, not on `main`.

## Stage 1: Page inventory (before you write any prose)

Write a table with one row per page that the change adds, changes, merges, or deletes:

| Path | `content_type` | Reader task in one sentence | Existing page it extends, or why it must be new |

Then check each row:

- **Overlap.** Read `app/_indices/kong-harnesses.yaml`, `app/_landing_pages/kong-harnesses.yaml`, the sibling pages in the same folder, and the `app/_how-tos/kong-harnesses/sign-in-*.md` page for the same agent CLI. If an existing page covers the reader task, extend that page. A new page needs a reader task that no other page has.
- **Page type.** A how-to has copy-paste commands, one path, a validation step, and cleanup. If prereqs can create the state that the steps need (the AI Gateway quickstart, an Okta app, `profile create`), add those prereqs, as `sign-in-claude-code.md` does. If the state belongs to the reader and the task is linear (remove kong-harnesses, delete an invalid profile), keep the how-to and name that state in an inline prereq. Make the page a reference only when the steps cannot be copied and run as written, for example an MDM tenant or a fleet build.
- **One path per how-to.** If a how-to has a second task inside it (upgrade, recover from a broken state, remove leftovers), that task is a separate page or a section of a reference page.
- **No placeholders.** Do not add placeholder pages, template pages, or pages for features that are not released. Do not draft unreleased features inside `{% comment %}` blocks. One exception: content for agent CLIs that the CLI supports but the current release hides (for 2.4, every agent CLI except Claude Code) stays commented out. Do not delete it, and do not count its words.
- **Errors and troubleshooting.** Sign-in and identity provider messages go into `app/kong-harnesses/sign-in/errors.md` or the table in `app/kong-harnesses/identity-provider/checks.md`. Other error messages go into `app/kong-harnesses/errors.md`. New `doctor` checks go into `app/kong-harnesses/troubleshooting.md`. Do not start a new troubleshooting page for one feature.
- **No copies.** Before you add a section, search the base branch for the same content (`git grep`). If another page already covers it, move the content or link to it. Do not copy it.

**Stop here** if the change adds, merges, splits, or deletes a page. Show the inventory to the user and ask them to get a docs writer to approve it, in the issue or the PR description. Then continue. If the change only edits existing pages, continue without approval.

## Stage 2: Draft against the approved shapes

Use the shape for the page type in `references/page-shapes.md`. Copy the structure from the named example page, not its words.

- To scaffold a new how-to, use the `how-to-starter` skill for the skeleton, then return here.
- For sentence-level rules, `prose-drafting` and its `references/prose-mechanics.md` apply.
- Every page opens with a plain definition of the core thing the page is about, in one or two sentences, and then the reader task.
- Add a Mermaid diagram when the reader must follow a flow between three or more parties (for example the developer, the identity provider, kong-harnesses, and the gateway).

## Stage 3: Trim and source check (before every push)

Run both checks in `references/trim-and-sources.md` on every page that the change touches:

1. **Trim.** Apply the reader-action test to every paragraph, table cell, note, and list item. Cut or link out what fails. Report the word count of each page before and after the trim.
2. **Sources.** Every flag, argument, exit code, default, and behavior claim must trace to the generated help in `app/_includes/kong-harnesses/help/` for the target release, to `app/_changelogs/kong-harnesses.json`, or to a source the user gives you. List the claims that you cannot trace.
3. **Conventions.** Check the page against `references/page-shapes.md` again:
   - No `skip_tool: true`, and `min_version` is set.
   - Each command links to its reference page at its first mention.
   - A how-to has a `{% validation %}` block, and its cleanup removes what the page created.
   - Every link and `related_resources` URL exists on the base branch.
   - Every step still works where it runs. For example, no `kong-harnesses` command comes after the step that uninstalls it.

Then tell the user:
- The word count of each page, before and after the trim.
- Any page over its size signal, and why it must stay that long.
- The list of untraced claims. These go in the PR description, under "Claims for the SME to check". Do not delete a claim silently, and do not present it as checked.

## Stage 4: Answer review comments

When the user asks you to fix review comments from a docs writer or from the KSAI bot, follow `references/review-response.md`. In short: make the smallest fix, do not add content to answer a question, do not let the word count grow without a reason, and push all fixes together.

After the fixes, run Stage 3 again.
