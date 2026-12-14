# Information overload

Applies to hand-written concept and reference pages (`content_type: reference` or `concept`), and to how-tos (`content_type: how_to`) under the separate how-to signals in [How-tos](#how-tos). Skip the page if it is a plugin or entity page, a changelog, a glossary, or a lookup page whose length comes from one large table with short cells or a schema-driven field list. Table cells that hold several paragraphs, lists, or steps count as prose.

Post at most one finding per page, and at most two per PR. Raise it as a question, never a rewrite.

## When to fire

Fire only when the PR makes a significant edit to the page. That means it adds or substantially rewrites a section: a new H2 or H3, roughly 150 or more added words of prose, a new code block, or a new tab group.

Do not fire on typo fixes, wording or link tweaks, renames, or small edits that leave the page structure unchanged. Do not fire when the PR only moves existing content.

## What counts as overloaded

Judge the page as it reads after the PR. Flag when it has at least one size signal and at least one mixed-jobs signal.

**Size signals** (the 95th percentile of reference pages is about 2,100 words and 18 headings):
- More than about 2,000 words of prose, not counting code blocks.
- More than 18 headings in total, or more than 8 H2s.
- More than 10 H3s on the page.

**Mixed-jobs signals.** The page does three or more of these jobs at once:
- Explains a concept.
- Provides a lookup table or field list.
- Helps the reader decide between options ("when to use X instead of Y").
- Describes behavior per product or platform.
- Walks through configuration, with steps or tabs.
- Lists limitations.

**Implementation-detail signal.** Count this as one more mixed-jobs signal when the added text lists internal behavior that changes nothing the reader does: byte or length limits, parsing and normalization rules, internal timers or retry settings, or environment variables that the reader never sets. Name one example in the finding and ask what the reader does with it.

## How-tos

For a how-to, flag when the page as it reads after the PR has at least one of these signals:
- More than about 1,200 words of prose, not counting code blocks, frontmatter, and includes. Most how-tos are under 950 words.
- A second reader task inside the page, such as upgrading, recovering from a broken state, or removing leftovers, under its own H2 or H3.
- Table cells or callouts (`{:.info}`, `{:.warning}`) with three or more sentences of edge cases. FAQ entries do not count.

Ask whether the extra task or the edge cases belong on a reference page or a separate how-to. Do not apply the mixed-jobs signals to how-tos.

## How to report

Name the signals you measured, for example "about 3,400 words, 19 headings, and the page explains the concept, compares options, and walks through setup for four credential types". Ask whether the page should be split.

Suggest a split point only when the page itself supports it, such as step-by-step configuration that could be a how-to, or a decision guide that could stand alone. Do not write replacement text.

## Do not flag

- Length that existed before the PR when the diff adds no section.
- Pages that are long because they are generated or table-driven.
- Partner-authored third-party plugin prose.
- A page the PR is already splitting or trimming.
