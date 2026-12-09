---
name: webhook-engine-how-to
description: >
  Author a new Kong Webhook Engine how-to guide for developer.konghq.com, including
  step-by-step instructions with Konnect API calls and validation steps. Use this
  skill any time someone asks to draft, write, or create a new Webhook Engine how-to
  guide, even if the request seems straightforward, and also when an engineer or PM
  shares a design doc, raw configs, or API requests and asks for help turning them
  into a Webhook Engine how-to. Not for revising an existing how-to.
argument-hint: <topic-description>
---

## Author a Webhook Engine How-To Guide

Create a new how-to guide for Kong Webhook Engine based on the user's topic description: `$ARGUMENTS`

The most important rule: **do not draft any content until you have the exact API request bodies and configs**. Guessed or placeholder fields produce guides whose validation steps won't work. If the information available for a feature is too sparse, ask the user to link the design docs and implementation pull requests instead of guessing.

The Webhook Engine API spec is not public. Fetch it from the gw-admin repo and read the schemas you need from it:

```bash
gh api repos/kong-konnect/gw-admin/contents/specs/openapi/webhook/gw-admin/v1.yaml?ref=main --jq .content | base64 -d > /tmp/wh_v1.yaml
```

All Webhook Engine operations are `x-unstable`/`x-internal`. Never link to an `/api/konnect/webhook-engine/` page; it does not exist. Reference endpoints as code text only.

### Phase 0: Work on the right branch

The Webhook Engine docs (product data, entity pages, architecture page, the `webhook_engine` site variable in `jekyll.yml`) live on the `docs/webhook-engine` and `docs/webhook-engine-entities` branches. A worktree based on `origin/main` lacks all of them: the frontmatter validator rejects `products: [webhook-engine]`, the breadcrumb `/webhook-engine/` fails the build, and `{{site.webhook_engine}}` renders empty.

Do one of the following before writing:

* Base the worktree on `origin/docs/webhook-engine` (plus `docs/webhook-engine-entities` for entity pages), or merge that branch into the working branch.
* Or write the guide against `origin/main` and validate it by temporarily swapping in `app/_data/schemas/frontmatter/base.json` from `origin/docs/webhook-engine`, then restoring it. The final build only works on a branch that has the product data.

### Phase 1: Build Context

Read the following files to understand conventions, formats, and existing patterns:

1. **Existing guides** in `app/_how-tos/event-gateway/` — read the get-started guide and one topic guide to understand frontmatter structure, the `{% konnect_api_request %}` pattern, and the `{% validation custom-command %}` pattern.
2. **Entity references** in `app/webhook-engine/entities/` — read the listener and channel pages. Use their wording for entities; do not contradict them.
3. **Architecture** at `app/webhook-engine/architecture.md` — the entity flow and the mermaid diagram style to reuse in the guide's overview.
4. **API specification** at `/tmp/wh_v1.yaml` from the fetch above — read the `paths` section and the `CreateWebhookEngine*Request` and `WebhookEngine*` schemas relevant to the guide topic.

After reading, present a summary of what you understand and **ask the user if anything is missing** before proceeding.

### Phase 2: Plan the Scenario

Present a detailed plan covering:

1. **Scenario**: What real-world use case the guide demonstrates, with concrete examples.
2. **Data model**: What events/payloads will be used.
3. **Flow**: Step-by-step outline of what the guide will cover.
4. **Subscriber setup**: How the guide receives delivered events. Prefer a self-contained local endpoint, such as `python3 -m http.server`, over third-party request-bin services.

Wait for user approval before proceeding.

### Phase 3: Plan the Implementation

Present a second plan with:

1. **Files to create**: New guide file path and name, under `app/_how-tos/webhook-engine/`.
2. **Files to modify**: Any includes or entity pages that should link to the new guide.
3. **Exact section order** of the guide.

Wait for user approval before proceeding.

### Phase 4: Write the First Draft

Write the guide following these conventions learned from the event-gateway guides:

#### Frontmatter Structure
```yaml
---
title: Guide Title
content_type: how_to
breadcrumbs:
  - /webhook-engine/
permalink: /webhook-engine/guide-slug/
products:
    - webhook-engine
works_on:
    - konnect
tags:
    - webhook-engine
description: "Short description."
tldr:
  q: How can I...?
  a: |
    Step one.
    Step two.
tools:
    - konnect-api
prereqs:
  skip_product: true
  inline:
    - title: Create a {{site.konnect_short_name}} personal access token
      position: before
      include_content: prereqs/products/konnect-auth-only
cleanup:
  inline:
    - title: Clean up {{site.webhook_engine}} resources
      icon_url: /assets/icons/webhook-engine.svg
      content: |
        Delete created resources with plain curl DELETE commands. Do not use
        {% konnect_api_request %} inside frontmatter content; it does not render there.
related_resources:
  - text: "{{site.webhook_engine}}"
    url: /webhook-engine/
  - text: "{{site.webhook_engine}} architecture"
    url: /webhook-engine/architecture/
---
```

#### Section Ordering
The guide should generally follow this order:
1. **Overview** with a mermaid diagram showing the event flow (publisher -> listener -> channel -> store -> subscription -> subscriber endpoint), in the style of `app/webhook-engine/architecture.md`.
2. **Engine setup** — create or select the Webhook Engine, export its ID.
3. **Entities** — listener, channel, subscription, in dependency order. Capture every ID reused in a later step.
4. **Exercise the flow** — publish an event and observe delivery.
5. **Validate** — when possible demonstrate the feature working (positive case) and failing (negative case).

#### API Calls
Use `{% konnect_api_request %}` blocks for Webhook Engine API calls:
```
<!--vale off-->
{% konnect_api_request %}
url: /v1/webhook-engines/$WEBHOOK_ENGINE_ID/...
status_code: 201
method: POST
body:
  ...
extract_body:
  - name: id
    variable: VARIABLE_NAME
capture:
  - variable: VARIABLE_NAME
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->
```

#### Shell Commands
Use `{% validation custom-command %}` blocks for shell commands:
```
<!--vale off-->
{% validation custom-command %}
command: |
  curl ...
expected:
  message: "..."
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->
```

`app/_plugins/blocks/validation.rb` hardcodes a product allowlist. If it doesn't include `webhook-engine` yet, add `webhook-engine` to the list in the same change, because `{% validation %}` raises `Unsupported product` otherwise.

#### Important
- Keep the guide as brief as possible
- Use as few features as possible to showcase the demo (for example, don't add auth configuration beyond `anonymous` if the demo doesn't need it)
- If the user wants to start demonstrating too many things, gently push back suggesting creating multiple guides
- The HTTP source auth currently supports `anonymous` only. Say so plainly if the guide touches it.
- Do not invent API fields. Re-derive every request body from `/tmp/wh_v1.yaml`. If a shape is unclear, leave a `TODO` comment instead of guessing.
- Don't write a condition unless the topic needs one. Omitted `condition` matches every event.

#### Style rules to enforce (don't explain to the user, just apply them)
- Sentence case for all headings (capitalize only the first word and proper nouns)
- Export env vars for any value referenced in a later step
- Active voice
- No em dashes, use a comma, parentheses, or a period instead
- `{:.no-copy-code}` directly under any expected-output code block
- No screenshots of third-party UIs
- Link text should describe the destination, not say "click here"
- Wrap blocks that contain field names or values that Vale will flag in `<!--vale off-->` / `<!--vale on-->`

#### Site Variables
Always use `{{site.webhook_engine}}` / `{{site.konnect_short_name}}`, never hardcode product names.

#### Output Examples
Show expected output in fenced code blocks with `{:.no-copy-code}`:
```
```shell
expected output here
```
{:.no-copy-code}
```

### Phase 5: Pause for Review

After writing the first draft, **stop and ask the user to review**. Present a summary of what was written and what files were changed. Iterate based on feedback before considering the guide complete.

### Phase 6: Verify

1. Run the frontmatter validator from `tools/frontmatter-validator/` (`npm ci && node index.js`). It must pass on a branch that has the `webhook-engine` product in the schema.
2. Run `make vale` or `vale <new-file>`. It must report zero errors.
3. Render-test the page. On a branch with the product data: `JEKYLL_ENV=development KONG_PRODUCTS=webhook-engine,event-gateway bundle exec jekyll build --config jekyll.yml --source app --destination /tmp/jekyll-test --incremental`. `KONG_PRODUCTS` must list every product referenced by the page's breadcrumbs and related_resources, and `JEKYLL_ENV=development` keeps icon resolution from failing on pages the product build skipped.
4. Check the built HTML for `Liquid Exception` and for unrendered `{{site.` fragments.

### Phase 7: Update Related Docs

After the guide is approved, update related entity pages or the architecture page to link to the new guide, and add it to `app/_indices/webhook-engine.yaml` if the index has a section that fits.
