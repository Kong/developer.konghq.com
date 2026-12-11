# Approved page shapes for kong-harnesses docs

The example pages are on the kong-harnesses release branch, after the docs team's
review. Copy their structure. Read the example page before you draft a page of that type.

## Conventions for every page

- **Frontmatter.** Read the schema for the `content_type` in `app/_data/schemas/frontmatter/` before you write frontmatter. Every kong-harnesses page has `tools: [kong-harnesses]`, plus any other tool the page runs, such as `kongctl`. A page for a new feature has `min_version` set to the first release that has the feature, for example `ai-gateway: '2.4'`.
- **Install steps.** Never write install steps on a page. A how-to lists `kong-harnesses` in `tools:`, and the shared prereq `app/_includes/prereqs/tools/kong-harnesses.md` renders them. Install details belong in `app/_includes/tools/kong-harnesses/install/`.
- **Other shared content.** Before you write a prereq, cleanup, or repeated step, look in `app/_includes/kong-harnesses/`, `app/_includes/prereqs/auth/oidc/okta-kong-harnesses.md`, and `app/_includes/how-tos/steps/kong-harnesses-anthropic-model.md`. Use the include.
- **Names.** Use one name for each thing on a page, and use the name that the CLI help uses. For example, do not switch between "doctor report" and "support report", or between "Hermes" and "Hermes Agent". Write the tool name the same way as the sibling pages do (`kong-harnesses` or `{{site.kong_harnesses}}`). Use `{{ site.claude_code }}` and `{{site.ai_gateway}}` for product names.
- **Commands.** Link each command to its reference page at its first mention, for example [`kong-harnesses profile activate`](/kong-harnesses/profile/activate/). Every command must include its required arguments.
- **Generated files.** Never edit `app/_includes/kong-harnesses/help/` or `app/_changelogs/kong-harnesses.json`. A sync workflow writes them.
- **Tables.** Use the `{% table %}` block, never a Markdown pipe table.
- **Lists.** A list of four or more items in a sentence becomes a bullet list, introduced by a sentence that ends with a colon.
- **UI steps.** Follow `docs/ui-steps-standards.md`. For example: From the **X** dropdown menu, select "value". Click the action menu icon (not "the ellipsis").

## How-to

Example: `app/_how-tos/kong-harnesses/sign-in-claude-code.md` (about 570 words).

- The `prereqs` create everything the steps need: the AI Gateway quickstart, the provider key, the identity provider app, and the agent CLI. The reader does not need an existing profile or an existing fleet.
- The steps create their own resources with real names (`quickstart`), not `PROFILE_NAME` placeholders, unless the reader must supply the value.
- One path, from the first step to the `{% validation %}` block. Platform differences go in `{% navtabs %}`, not in "if you use X" sentences.
- The `cleanup` block removes everything the how-to created.
- The opening is one or two sentences: what the reader gets, and how.

When the task needs state that belongs to the reader, such as an installed profile to remove, keep the how-to and name that state in an inline prereq. Example: `app/_how-tos/kong-harnesses/remove-kong-harnesses.md`. If the steps cannot be copied and run as written, the page is a reference. Examples: `app/kong-harnesses/roll-out-claude-code-through-mdm.md` and `app/kong-harnesses/remove-a-claude-code-fleet-build.md`. A reference page can have numbered procedures. It does not claim to run end to end.

## Errors

Example: `app/kong-harnesses/errors.md`.

- Group errors by command area (profile, sign-in, client setup, setup, fleet build).
- Inside a group, use a `{% table %}` with the columns for the message, the cause, and what to do. Do not give each error its own heading. The writers cut this page from 71 headings to 21.
- The message column quotes the part of the message that the reader can search for.
- "What to do" is one or two sentences, or a command. Link to a page for longer fixes.

## Troubleshooting

Example: `app/kong-harnesses/troubleshooting.md` (about 1,300 words, cut from 3,900).

- Tell the reader to run `kong-harnesses doctor` and to follow its `fix:` line first.
- A `{% table %}` with one row per check: the check, what it checks, and what to do when it fails.
- One or two sentences per cell. Do not describe each edge case of a check. If the `fix:` line already says what to do, the table cell does not repeat it.

## Identity provider and other checks

Example: `app/kong-harnesses/identity-provider/checks.md`.

- A "fix a sign-in error" table: the message, and what to change in the identity provider.
- Do not list the internal validation rules (byte limits, URL normalization, parameter counts). The writers cut these sections, and the page went from about 2,050 to 1,270 words.

## Command reference

Examples: `app/kong-harnesses/profile/activate.md`, `app/kong-harnesses/doctor.md`.

- The page renders the generated help include. Prose on the page explains when to use the command and what to do next. It does not restate the flags.

## Concept and administrator reference

Examples: `app/kong-harnesses/profiles-for-administrators.md`, `app/kong-harnesses/fleet-build-options.md`.

- Open with what the thing is, in plain words: "A kong-harnesses profile is a JSON file that holds the connection settings…" Do not open with edge-case definitions.
- When values come from several sources, explain the order with a table (source, where you set it, when it is read), not with paragraphs.
- On these concept pages, do not use bold lead-ins at the start of bullets in place of headings or a table. Short bold labels in a list of checks, as in `identity-provider/checks.md`, are fine.
