# Process details for aha-release-doc-tickets

## Aha query shapes (avoid blowing out context)

Reading a whole release with full feature detail in one call is too big —
confirmed: `read_records` on a 34-feature release with
`include: ["feature"]`, `association_fields: "standard"` returned 127k
tokens and failed outright. Always go cheap-first, then deep-selectively:

1. **Get the feature list cheaply**: `read_records` with
   `record_type: "release"`, `record_ids: ["<release-id>"]`,
   `include: ["feature"]`, `association_fields: "minimal"`,
   `fields: "standard"`. This returns `features.records[]` with id,
   reference_num, and name — enough to build the Phase 1 list and plan
   batches. It does not include description/requirements text.

2. **Pull description/requirements per feature in small batches**: use
   `read_records` with `record_type: "feature"`, `record_ids: [...]` (batch
   of ~5-8 at a time, not all 34 at once), `fields: "standard"`. Only go to
   `fields: "detailed"` for a single feature at a time if you need custom
   fields (links to Jira/PRDs/docs) that "standard" doesn't surface.

3. If a single feature's content is still large (some features carry long
   requirement docs), read that one alone rather than batching it with
   others.

4. Jira/PRD/Google Doc/Slack links usually live in the feature's
   `description` body or `custom_fields` — check both. Don't assume a fixed
   custom field name; inspect what's actually there per org.

5. Whether a feature is a Kong Gateway backport is also usually stated in
   the Aha feature itself (description, project, or a linked parent/child
   record) — check there rather than inferring it from the feature name
   alone.

## Where Phase 1 output lives

Write the Phase 1 explainer cards to a single markdown file instead of
leaving them only in conversation, so they survive context compression and
so re-opening the release later doesn't mean re-querying Aha and
re-deriving the explanations from scratch. Use the session scratchpad
(`/private/tmp/claude-.../scratchpad/`, path given in the environment
block) unless the writer asks for it to persist somewhere durable (e.g. if
they want to come back to it after the session ends) — in that case, ask
where, don't default to committing it into the repo, since this is a
working doc, not a deliverable.

Name the file after the release, e.g. `ai-r-20-2.5-ga-triage.md`, with one
card per feature in the Phase 1 format from SKILL.md, in release order.

## Title and ticket conventions, confirmed from the repo

- **Milestone**: GitHub milestones for AI Gateway releases follow the
  pattern `AIGW <version>` (e.g. "AIGW 2.5", "AIGW 2.4", "AIGW 2.6"). Check
  `gh api repos/Kong/developer.konghq.com/milestones --jq '.[] | {title,
  number}'` for the current list — don't assume one exists, confirm the
  exact title/number before filing, and ask the writer if the release name
  doesn't map obviously to one.
- **Labels**: `product:ai-gateway` for AI Gateway features. Add `internal`
  if the ticket is scoping/planning rather than itself a published-doc
  change (most tickets from this process will be, since they're filed
  before or alongside implementation). Size label (`size: S` / `size: M` /
  `size: L` / `size: XL`) matching the Size field in the issue body.
- **Title format**: `<Area>: <short description>`, where Area is the
  product/surface (e.g. "AI Access Policy Engine", "DCGW + AIGW",
  "kong-harnessess"), not the Aha feature's internal name if that's
  jargon-heavy.
- **Good reference ticket** (what this process aims to reproduce):
  https://github.com/Kong/developer.konghq.com/issues/8561 — note its
  Jobs to be done is plain, states the specific what/why/behavior change,
  and its DoD lists concrete actions, including an explicit open question
  it doesn't pretend to answer.
- **Weak reference tickets** (what to avoid): #8184 (no JTBD at all, just
  file + bullets, fine for an experienced DCGW writer but doesn't stand
  alone), #8496 (DoD is a wall of raw config/schema field names translated
  from a changelog, not translated into human terms — a human has to
  decode it same as an Aha ticket would make the writer do).

## Filing the issue

Only after explicit approval, per feature:

```
gh issue create --repo Kong/developer.konghq.com \
  --title "<Area>: <short description>" \
  --body-file <path-to-drafted-body> \
  --milestone "<confirmed milestone title>" \
  --label "product:ai-gateway" --label "size: <S|M|L|XL>"
```

Build the body from `.github/ISSUE_TEMPLATE/docs-ticket-template.md`'s
section headers exactly (Jobs to be done, Definition of done, Information,
Due date, Size) so it renders the same as a hand-filed ticket.
