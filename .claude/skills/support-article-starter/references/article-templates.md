# Support article templates

Replace every `<...>` value. Delete any optional key or section you do not use. Never
leave a placeholder in the finished file.

## Troubleshooting article

Use when something fails or behaves wrong. About 200 of the existing articles use this
shape.

````markdown
---
title: "`<error string>` error when <situation>"
content_type: support
description: <One sentence: what fails, when, and what fixes it.>
products:
  - gateway
works_on:
  - on-prem
  - konnect
min_version:
  gateway: '3.10'
related_resources:
  - text: <Title of the linked page>
    url: /<root-relative-path>/
tldr:
  q: Why does <symptom> happen when <situation>?
  a: |
    <Cause in one or two sentences.> <Fix in one or two sentences, with the
    exact `config_key` or command.>
---

## Problem

<What the reader sees, in one or two sentences. Quote the error or log line.>

```text
<exact error or log output>
```
{:.no-copy-code}

## Cause

<Why it happens. Delete this section if the cause is unknown.>

## Solution

1. <First action.>

   ```bash
   <command>
   ```

1. <Second action.>

## Validation

<How the reader confirms the fix worked. Delete this section if there is no check.>
````

## How-to article

Use when the reader wants to do a task and nothing is broken. About 120 of the existing
articles use this shape.

````markdown
---
title: <Task as a noun phrase, for example "Creating a Consumer credential with the Admin API">
content_type: support
description: <One sentence: what the reader does and how.>
products:
  - gateway
works_on:
  - on-prem
  - konnect
tldr:
  q: How do I <task>?
  a: |
    <The key steps in two to four sentences, with the exact endpoint, command,
    or config key.>
---

## Overview

<When the reader needs this and what they end up with. Two or three sentences.>

## Steps

1. <First step.>

   ```bash
   <command>
   ```

1. <Second step.>

## Validation

<How the reader confirms it worked. Delete this section if there is no check.>
````

## Tables

Never use Markdown pipe tables. Write tables with the `{% table %}` block at the start of
the line (not inside a list item, or the build fails):

```
<!--vale off -->
{% table %}
columns:
  - title: Setting
    key: setting
  - title: Effect
    key: effect
rows:
  - setting: "`nginx_worker_processes`"
    effect: Sets the number of NGINX worker processes.
{% endtable %}
<!--vale on -->
```

## Callouts

```markdown
{:.warning}
> Back up the database before you run the migration.
```

Use `{:.info}`, `{:.warning}`, or `{:.danger}`.

## Liquid in code

Wrap any `{{` or `{%` that must show as text. Wrap one expression:

````markdown
```yaml
image: {% raw %}{{ .Values.image.repository }}{% endraw %}
```
````

Or wrap the whole block:

````markdown
{% raw %}
```yaml
image: {{ .Values.image.repository }}
tag: {{ .Values.image.tag }}
```
{% endraw %}
````

## Good examples in the repo

- `app/_support/pg_max_concurrent_queries-per-worker-process.md` (troubleshooting with a
  complete tldr)
- `app/_support/configuration-does-not-fit-in-lmdb-database-error.md` (error title, output
  block with `{:.no-copy-code}`)
