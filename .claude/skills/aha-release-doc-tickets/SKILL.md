---
name: aha-release-doc-tickets
description: >
  Turns an Aha release (e.g. "AI-R-20 2.5 GA") into docs GitHub issues for
  developer.konghq.com. Reads every feature in the release, explains each one
  in plain human language (what it does, who'd use it, why), lets the writer
  triage which need docs, then for the ones that do, searches the repo to
  work out the exact files/doc types and drafts a GitHub issue in the repo's
  docs-ticket-template format. Use this whenever someone wants to go through
  an Aha release and generate docs tickets, says "run the Aha ticket process
  for this release", "triage this release for docs", or names an Aha release
  ID/name and asks what needs documenting. Distinct from
  `feature-docs-from-prd` (drafts actual doc content once a feature has real
  grounding — a spec diff or PR) and `release-changelog` (summarizes docs
  that already changed for a release, not upcoming ones).
---

Read `references/process.md` before doing anything else. It has the Aha
query patterns that avoid blowing out context, the exact output format for
each phase, and the repo's milestone/label conventions. Don't skip it even
if the task looks like "just summarize some tickets."

## Why this skill exists

The old way of doing this (plain back-and-forth with an agent reading raw
Aha tickets) had two failures:

1. **Context blowup during understanding, then loss during ticket-writing.**
   Aha tickets are written for engineers, not readable by a technical writer
   without back-and-forth to decode them. That back-and-forth ate context,
   and by the time it came to write the actual ticket, the understanding
   from the conversation had been compressed away.
2. **Aha tickets omit exactly what a docs ticket needs most**: the use case
   (in words a customer would use, not a developer), who would reach for the
   feature, and why they'd pick it over an alternative. Tickets also bury
   this under raw config-field names that don't mean anything to a human
   reader until translated.

This skill fixes both by (a) writing the "what does this even do" output to
a durable file instead of leaving it in conversation, so it survives context
compression, and (b) making the human-readable JTBD/use-case/who/why
explanation a **mandatory, explicit step** before any ticket gets drafted,
not an afterthought.

## The three phases

Run these in order. Don't start Phase 2 for a feature until the writer has
said it needs docs. Don't draft a Phase 3 ticket until the writer has agreed
on the Phase 2 scope.

### Phase 1 — Explain every feature in plain language

For the named release, pull every feature (cheaply — see
`references/process.md` for the exact call shapes) and produce one
plain-language card per feature:

- **Jobs to be done** — one combined narrative, not split into separate
  "What it does" and "Why/JTBD" headings or lines. Lead with the situation
  (what someone can't do today, or what's awkward/broken about the current
  behavior), then what the feature lets them do about it. Who'd be in that
  situation belongs inside this narrative too, never a separate "Who" line
  or label. Write it as one or two short paragraphs, in the register of a
  person describing a problem to a colleague, not a changelog entry. No raw
  config/field names or internal mechanism detail (plugin names, ARN
  internals, etc.) unless the name itself *is* the user-facing concept —
  assume general AI Gateway product knowledge, not reference-level recall
  of this specific feature. Good reference for this tone and shape:
  https://github.com/Kong/developer.konghq.com/issues/7474, and this
  confirmed-good example (two short paragraphs, situation first):

  > Today, an AI Model's routing rule (`config.route.model`) can only map a
  > single alias to a target. If you want clients to reach the same target
  > by more than one name, for example during a gradual client migration,
  > or because two teams each have their own naming convention, you can't:
  > you have to pick one alias per target. This release lets routing rules
  > accept more than one alias for the same target, so you can expose
  > several client-facing names for one underlying model without
  > duplicating the target.
  >
  > Separately, when a target's upstream model is identified by an opaque
  > value (for example, a Bedrock inference profile ARN instead of a
  > readable model name), cost and usage metrics today show that opaque
  > value. That makes a cost dashboard hard to read, since you see ARNs
  > instead of model names. This release reports the configured alias
  > alongside it in metrics, so a human-readable name shows up even when
  > the underlying identifier isn't one.

- **Docs need** — state your best-guess Yes/No/Maybe, and lead with a
  plain sentence naming the spirit of what needs documenting, not just a
  confidence rating. E.g. "Docs need: Yes — document the flow from adding
  a model from Catalog to AIGW." or "Docs need: Maybe — depends on whether
  this ships user-facing; if so, document how a deployed route differs
  from one created manually." Call out the Aha record's stage (Tech
  Preview, public beta, private beta, GA, etc.) here if it has one, but
  stage alone is rarely a reason to hold: Tech Preview and public beta
  features are public and get documented normally, same as GA, if the
  writer says they need docs. Only private beta is a reason to flag
  "might not need docs yet", since a private-beta feature isn't visible
  to customers who aren't in it. Don't default to "hold until GA" just
  because a stage field says pre-release.
  Then, if you found specific existing pages that are impacted, list them
  by file path (not by page title) so a writer can jump straight to the
  file, each with what's wrong or what needs to change: "`app/
  _ai_gateway_entities/ai-model.md`'s routing-rules section documents the
  alias list as 'limited to one value' — that line and its example need an
  update." If you found nothing concrete yet, say that plainly ("haven't
  located existing coverage, worth a closer look") rather than padding it
  with reasoning about your own search process — don't invent a file
  reference you're not sure applies.
- **Backport flag** — only mention backport status on the card at all when
  the feature actually is one. Don't add "Not a backport" noise to every
  other card; that's summarized once in the backport-flags section at the
  end of the file instead (see below).

Write all of this to one file (see `references/process.md` for where) and
present it to the writer in one pass, not ticket-by-conversation-turn. The
writer reads it, asks follow-ups on specific features (now scoped and cheap,
since the explainer already did the translation work), and tells you which
features need docs tickets.

For features that don't have a specified use case or persona/role, clarify
that you're speculating, but still speculate about what these would be as
part of the Jobs to be done narrative. Many AHA tickets won't state these
things outright.

### Phase 2 — Scope the DoD for flagged features

For each feature the writer flagged as needing docs:

- **One docs issue per Aha ticket, always.** Never group several Aha
  tickets into one docs issue or one set of DoD bullets, even when they
  ship together or touch the same page (e.g. AI-297 and AI-328, or AI-275
  and AI-309). Give each Aha ticket its own DoD block. If two tickets
  overlap, say so in each one's DoD or Information instead of merging
  them. The same applies to provider families: each provider is its own
  issue.
- Search the repo for related existing pages (grep by plugin/entity/policy
  name, check `app/_ai_gateway_policies/`, `app/_how-tos/ai-gateway/`,
  `app/ai-gateway/`, and any linked spec in `api-specs/` or
  `app/.repos/kong-plugins/` if present).
- Propose the exact files to edit, or for genuinely new docs, the doc's
  purpose, page type (how-to/reference/concept/landing), and rough content
  ideas if you have any — not invented content, just a pointer for whoever
  drafts it later.
- This produces planning bullets, not actual prose. Don't draft doc content
  in this phase.
- Work this out collaboratively. Show the proposed DoD bullets **as their
  own message, separate from any Phase 3 draft**, and stop there. Do not
  write the Phase 3 issue draft in the same turn as the Phase 2 bullets,
  even if the scope seems obvious or the feature is simple. Wait for the
  writer to confirm or adjust the bullets before drafting Phase 3 at all.
  The DoD that lands in the final ticket is exactly the writer-approved
  Phase 2 bullets, carried over, not a DoD you compose fresh while
  assembling the issue template in Phase 3.

### Phase 3 — Draft the GitHub issue

Draft one issue per Aha ticket (never combine tickets). Combine Phase 1 and Phase 2 output into the repo's docs ticket template
(`.github/ISSUE_TEMPLATE/docs-ticket-template.md`):

- **Title**: `<Area>: <short description>` (match the casing/format of
  existing tickets, e.g. "AI Access Policy Engine: document AI Gateway 2.4
  changes").
- **Jobs to be done**: the polished combined narrative from Phase 1,
  carried over as-is or lightly tightened, in plain language, not reaching
  back into Aha's phrasing. No separate "What it does"/"Why"/"Who"
  headings or lines in the final ticket, just the narrative.
- **Definition of done**: the Phase 2 bullets, verbatim or lightly copy-
  edited, exactly as the writer already approved them in the separate
  Phase 2 message. Never compose new DoD bullets at Phase 3 time, even to
  fill a gap you notice while assembling the template — go back to Phase 2
  and get it approved first.
- **Information**: the Aha record link, always. Plus any Jira ticket, PRD,
  Google Doc, or Slack thread link, **only when that link is actually
  present in the Aha record's own description or custom fields** — don't
  add one you found elsewhere (e.g. by searching Slack yourself) even if
  it looks relevant. Never link the feature's related Aha ideas
  (`AI-I-...` records, `record_links`/`ideas` association) — those are
  Aha-internal cross-references, not something a docs-ticket reader needs
  or should follow. Eng PR links usually won't exist yet at this stage,
  only include one if it's really there.
- **Due date**: leave blank unless the writer gives one.
- **Size**: propose S/M/L/XL using the template's own rubric, based on
  comparable existing how-tos/reference pages.

Show the full draft and wait for approval. **Don't create the GitHub issue
unless the writer explicitly says to**. Issue creation itself
(`gh issue create`, milestone, labels) is covered in
`references/process.md`.

### Closing output — the no-docs ledger

After the issues are filed (or when the writer says the triage is done),
give the writer a list of every Aha ticket in the release that did **not**
get a docs issue, each with its ID, name, and **one sentence** on why the
writer decided no docs (use the reason from the writer's triage notes or
the Phase 1 card, e.g. "internal refactor, no behavior change", "already
tracked in issue #7474", "no runtime effect by itself"). Every feature in
the release must land in exactly one of two places: a filed issue, or this
ledger, so the counts add up to the release's feature total.

Purpose: the writer shares this list with anyone who asks, to show that
those tickets were deliberately triaged out, not forgotten. So:

- State plainly who decided and that it was deliberate. Don't invent a
  reason the writer didn't give.
- If a ticket was never explicitly decided either way (e.g. it was skipped
  during scoping), don't put it in the ledger as "decided no docs". List it
  separately as "not yet decided" and ask.
- Tickets folded into another ticket's issue by the writer's explicit
  decision (e.g. because the Aha record no longer exists) go in the ledger
  as "folded into <ID>", with the issue link.
