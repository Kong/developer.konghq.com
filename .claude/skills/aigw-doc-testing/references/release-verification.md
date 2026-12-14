# Release verification mode

Use this mode when the task is "verify the docs for a release" (for example "test everything in issue 8302" or "check these docs against the 2.4 release"), not when the task is to run one how-to. A release check covers more than the steps in a page: it compares docs, specs, and code, and it tests the claims the prose makes.

Each gate below is a stop. Present what the gate asks for, wait for the user's approval, then continue. Never widen a gate's scope on your own.

## Definition of done (per issue)

1. Address any harness findings the issue lists.
2. Run every example and how-to in the approved docs scope exactly as written.
3. Compare the docs with the approved code and spec sources, and list every difference.
4. Test the claims the prose makes (defaults, limits, rejections, supported modes and formats).
5. Verify each commented-out TODO in the approved pages, if there are any, then propose removing it or keeping it with a reason.
6. Report, then propose doc edits for approval.

## Gate 0: Environment and target

Resolve all of these before touching anything.

* **Issue and PR numbers.** Turn "this PR" or "this issue" into numbers. If a branch has no PR, diff against its real base (often a `release/ai-gateway-2.x` branch, not `main`). Never delete TODOs or edit outside this scope.
* **Branch.** Announce every branch switch. Don't start edits on a branch the user didn't name.
* **Gateway and image.** If a gateway is already running locally, confirm with the user that it is the one to test against. If none is running, ask which exact image and tag to use, and don't pick one yourself. Check the tag exists before deploying (see `deploy-and-tooling.md`).
* **Test prefix.** Name every entity you create `docs-verify-<issue>-<name>`, for example `docs-verify-8302-agent-1`. Confirm the prefix with the user at the start of each run. Cleanup deletes only names that start with it. Shared orgs hold other people's gateways, and some entities (for example the single Identity directory per org) aren't yours to delete.
* **Credentials.** See [Credentials](#credentials).

## Gate 1: Docs scope

List the candidate pages and group them:

* How-tos (`app/_how-tos/ai-gateway/`)
* Reference and concept pages (`app/ai-gateway/`)
* Entity and policy pages (`app/_ai_gateway_entities/`, `app/_ai_gateway_policies/`)
* Other docs (landing pages, includes, provider pages, anything else the issue touches)

Ask the user which groups and which pages to test. Don't test or edit a page that wasn't approved. Never touch generated content (`app/_references/`, `app/_api/`, `*/schema.json`, and the other paths the repo's `CLAUDE.md` lists).

## Gate 2: Code and spec crawl

Propose the sources and areas before reading any of them, then wait for approval.

* **kong-ee:** `origin/aigw-master`
* **platform-api:** `origin/main`
* **koko-private:** `origin/main`
* **ai-deck-converter:** ask the user for the path and branch, since it differs per machine. Check how it converts the 2.x entities and whether the feature under test is converted correctly.

Rules for the crawl:

* Fetch first. Compare with `git show origin/<branch>:<path>` before saying a checkout or a spec is stale. A local checkout can be days old.
* Check doc field names against the generated schema and against a live request before testing behavior.
* Write every difference down with its source file and branch.
* Treat `x-internal` and `x-unstable` fields as not public: flag them, don't document them.
* For "does this ship in release X" questions, a claim needs all four: the Jira ticket, the koko `x-min-runtime-version`, the changelog entry, and a live check.

## Run: claim testing

Run each example exactly as written first, because that is what a reader does. Then test the claims in the prose:

* Defaults and limits: set the value, hit the boundary, go one past it.
* Rejections: send an invalid value and check the status code and the error text.
* Supported modes and formats: try each one the page lists, and one it doesn't.
* Every positive result needs a negative control (a request that should fail, and does).

Validity rules:

* **Wait out propagation.** Org-wide rules take about 30 seconds. Rules for principals can take up to 10 minutes. A deleted rule stays active for about 30 seconds, so an early check gives a false positive.
* **Use fresh entity names.** Reusing a name inherits stale health state from the earlier entity.
* **Check the real status code.** A reported 500 has turned out to be a 429.
* **Use short `curl` timeouts and unbuffered output.** A backgrounded command that hits its timeout loses its output.
* **Restore settings you flipped.** Gateway settings, for example, go back to their original values.
* **Don't conclude from a 200.** Check the logs or the stored state when a policy can fail open.

Test technique:

* Use fake upstreams, guardrail services, and MCP backends on the Docker network when you need to control the behavior.
* Use the real services when the claim is about them (cloud guardrails, providers).
* Use isolated CLI configs for cloud tools (`CLOUDSDK_CONFIG`, `AWS_CONFIG_FILE`) so you never touch the user's own profile.
* Ask before using the user's personal cloud login. Don't download or run binaries: the sandbox denies it, so don't work around it. Mark what that blocks as untested.

## TODO comments

Only applies if the approved pages contain TODO comments. For each one, check whether the thing it tracks is done (code, ticket, live behavior), then propose removing it or keeping it with a reason. Don't remove one the user hasn't approved at Gate 3, and don't touch TODOs in pages outside the approved scope.

## Report

Give the user a table, one row per claim or example, not prose. Suggested columns:

* **Page and location** (file and heading or line)
* **Claim or example**
* **What you ran or read**
* **Result** (matches, differs, blocked)
* **Evidence** (status code, error text, file and branch)
* **Status**: `live-verified`, `source-verified`, or `untested`

Follow the table with a separate short list of what you could not verify and why (blocked by a tool, a missing credential, an unstable feature, an open engineering question). Unverified behavior stays out of the docs.

## Gate 3: Doc edits

Don't edit yet. Present a categorized list of proposed changes and let the user approve per item:

* **Factual error:** the page says something the product doesn't do.
* **Missing behavior:** the product does something the page doesn't say.
* **Stale or removed:** the page documents something that no longer exists.
* **Tooling and format:** examples or tabs that don't work with a tool (for example a CLI that rejects a new field).
* **TODO resolution:** remove or keep, with the reason.
* **Style only:** prose and formatting changes with no factual effect.

For each item give the file, the current text, the proposed text, and the evidence row from the report. Apply only the approved items, and leave them uncommitted for review in the IDE. Never commit, push, open or update a PR, or post to GitHub or Slack unless the user says so explicitly.

Rules for the edited pages:

* User-facing docs don't expose test provenance, gateway internals, or raw error dumps.
* Follow `app/contributing/index.md` and the style guide: one sentence per line, no em dashes, no "above" or "below", `{% table %}` blocks instead of pipe tables.
* Read the contributing guide and the style guide before the first edit.

## Credentials

The hard rule: **never put real key values anywhere**. That means not in the skill files, memory, reports, PR descriptions, scratch files, or command output, and not partially either. Refer to a credential by its variable name only.

* Keys live in `~/.aigw-test-keys.env`, outside any repo. Source it, and never print it.
* Don't echo variables to check them. Test that they are set (for example `[ -n "$VAR" ]`) instead.
* Don't leave credential files in the scratchpad when the run ends.
* A key you find in a file or a log is a secret too: don't copy it into a report.

## Exit checklist

* Zero leftover entities with the `docs-verify-<issue>-` prefix (list before and after).
* Flipped settings restored.
* No credential files in the scratchpad.
* `vale` and the frontmatter validator pass on the edited files.
* Edits left uncommitted, and nothing pushed.
* If asked to update a PR description: `gh api -X PATCH repos/Kong/developer.konghq.com/pulls/<n> -F body=@file` (`gh pr edit` fails here), pass `-R Kong/developer.konghq.com` when outside the repo, and re-read the body afterwards, because a stale browser edit can overwrite it.
