# Support articles

Applies to support (KB) articles in `app/_support/`, except security advisories in `app/_support/security/`. The support team writes these articles. Each finding goes to the article's author, so write it so that a support engineer can act on it without a docs writer.

Comment only on changed lines. If a rule does not say to ask a question, comment only when you can write the exact replacement. Silence is the default. Post at most one finding per rule per PR. List repeats in the same comment.

## Always flag

- **Customer data.** Flag customer or company names, real hostnames, public IP addresses, and email addresses. Also flag case or ticket numbers, tokens, passwords, and license keys. Suggest a placeholder such as `<your-token>`, `example.com`, or `my-service`. Not a violation: `localhost`, `127.0.0.1`, and private IP ranges (`10.x`, `172.16.x` to `172.31.x`, `192.168.x`). Also not a violation: `example.com`, Kong-owned hosts, and values inside `<...>` or `${...}`.
- **Forbidden links.** A link a reader is meant to click whose URL contains `support.konghq.com/support/s/` (internal KB, behind a login) or `github.com/Kong/kong-ee` (private repo). Suggest deleting the link or replacing it with a public page in `app/`. Not a violation: the same string as a required command argument or as quoted tool output, for example a `cosign verify --certificate-identity-regexp` value.
- **Legacy docs links.** A link to `docs.konghq.com`. If you find the target file in `app/`, suggest the root-relative path on this site. Remove version segments such as `latest` or `3.6.x`. If you cannot find the target file, ask the author for the correct page.
- **Unwrapped Liquid in code.** `{{` or `{%` inside a fenced code block or inline code that is not inside `{% raw %}` and `{% endraw %}`. The site runs Liquid on every page, so the text disappears or the build fails. Helm templates, Go templates, and Postman variables are the usual cases. Suggest wrapping the expression or the whole block. If the braces are a placeholder (`{{workspace}}`), suggest `<workspace>` instead. Not a violation: `{{site.*}}` variables, and Liquid tags the page uses on purpose (`{% table %}`, `{% navtabs %}`).
- **Plugin field names.** A plugin `config` field that is not in the plugin's schema. Check `app/_schemas/gateway/plugins/<version>/<Plugin>.json` (PascalCase file name, for example `FileLog.json`). Use the `min_version.gateway` version. If `min_version` is not set, use the newest LTS release in `app/_data/products/gateway.yml`. Cite the schema file. Snake case versus kebab case is the most common error. Suggest the exact field name from the schema.
- **Admin API calls.** A request whose path and method are not in `api-specs/gateway/admin-ee/<version>/openapi.yaml`, with the version chosen as in the previous rule. Ignore a leading workspace segment. Cite the spec file. If the spec has a close match, suggest the correct path. Otherwise, ask.
- **Environment variable format.** `KONG_X=value` inside YAML, or `KONG_X: value` in a shell command. Suggest the right form for the block: `KONG_X=value` in a shell, `KONG_X: "value"` in YAML.
- **Stub values.** An empty value without a placeholder (`KONG_SSL_CERT=`). Also a filler value such as `xxx`, `foo`, or `TODO`. Suggest a placeholder in `<...>` or a real example value from the article.
- **Question titles.** A `title` written as a question. Suggest a sentence-case noun phrase, and keep the question in `tldr.q`. If the article is about an error, keep the error string in the title and add when the error occurs.
- **Identifier mismatch.** The title, `tldr`, body, and quoted output use different names for one thing. For example, the `tldr` says `config.secret` and the body says `config.client_secret`. Another example is `/tmp/filelog` in one block and `/tmp/file.log` in another. Suggest the name the code uses.
- **Code fence without a language.** Suggest `bash` for commands, `yaml` or `json` for config, and `text` for output.
- **Article shape.** If something fails, the article is a troubleshooting article. It must use `## Problem`, `## Cause`, and `## Solution`. If the cause is unknown, `## Cause` is optional. If the reader does a task and nothing is broken, the article is a how-to article. It must use `## Overview` and `## Steps`. Both can end with `## Validation`. Flag other section names for these two shapes, and any empty section. Suggest the renamed or removed heading. Not a violation: a short explainer with one descriptive section.

## Raise as a question, never a suggestion

- **Unsupported version.** The article names or sets `min_version` to a release that `app/_data/products/gateway.yml` marks `sunset: true` or whose `eol` date has passed. Name the release and its `eol`. Ask whether the article applies to a supported release.
- **Missing validation.** The article has a runnable command or request, but no `## Validation` section that shows how to confirm the fix. Ask what the reader can run to check it.
- **Hidden prerequisites.** A step uses a Service, Route, Consumer, plugin, certificate, or file that the article never creates or names as a prerequisite. Ask the author to add the step or state what must exist first.
- **Fix does not match the cause.** The `## Solution` does not address the `## Cause`, or the `tldr.a` states a different cause than the body. Quote both. Ask which is correct.
- **Thin article.** The body has fewer than about 120 words of prose and no procedure. Ask whether the content belongs in a product FAQ instead of its own page.

## Do not flag

- Anything Vale, the frontmatter validator, or the link checker reports: dashes, positional words, product name variables, absolute `developer.konghq.com` links, legacy admonitions, backticks in headings, frontmatter schema errors.
- Anything the Core, Prose, Output blocks, Related resources, or UI inventory rules cover.
- Files in `app/_support/security/`.
- Quoted error text and log output, except for customer data in them.
- Pre-existing issues on unchanged lines.
