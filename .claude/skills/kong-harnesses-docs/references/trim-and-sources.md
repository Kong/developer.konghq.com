# Trim and source check

Run both checks on every page the change touches, before every push.

## The reader-action test

For each paragraph, table cell, note, and list item, ask: **what does the reader do differently because of this?**

- If the answer is a command to run, a value to set, or a decision to make, keep it.
- If there is no answer, cut it.
- If the answer applies only to a rare case, cut it or replace it with one sentence and a link to the page that covers the case.

Cut these by default. The docs team removed all of them in the first round:

- Internal limits and parsing rules, such as byte limits, URL normalization, character sets, and how many times a parameter can occur.
- Lists of environment variables, timers, or internal settings that the reader never sets.
- Text that repeats what the tool already prints, such as the `fix:` line of `doctor` or the text of an error message.
- Edge cases of an edge case: "When X and Y, and the profile is also Z, …".
- Qualifiers that pile up in a table cell. A cell has one or two sentences. If it needs more, the content belongs on another page.
- "For other tasks" link lists in the body. Related pages go in `related_resources`.
- Sentences that say the page is complete or that describe the page itself.

Real examples from the first round:

| Before | After |
|---|---|
| A table row about the `install` check that covered every folder that contains the file, when the check runs, and two remedies. | "On Windows, only administrators can change the kong-harnesses program file." / "Ask your administrator to reinstall kong-harnesses with its MSI." |
| An 8-line cell about automatic updates that listed `CLAUDE_CODE_RETRY_WATCHDOG_USAGE_LIMIT_RECHECK_MS`, PR status badges, and review hosts. | "Claude Code doesn't update itself, its plugins or its marketplaces. Upgrade with `claude update`…" |
| Sections on URL canonicalization ("At most 2,048 bytes of visible ASCII characters…") and callback parameter checks. | A table of sign-in error messages, and what to change for each. |
| A removal how-to that also covered invalid profiles, leftover keys, and per-user activations "regardless of the build's MCP mode". | A linear removal how-to (sign out, clean up, delete, uninstall, validate), and a separate page for leftovers. |

## Size signals

These are signals to check the page, not hard limits. Lookup tables, such as the errors table and the generated help, do not count.

- A how-to over about 1,200 words. Most how-tos on the site are under 950 words.
- A reference page over about 2,000 words that does more than one job, for example it explains a concept, compares options, and walks through setup.
- More than about 10 headings of the same shape (one per error, one per option). Use a table.
- A page that grew by more than half since the last review. Find out why before you push.

When a page is over a signal, tell the user which signal and why the page must stay that long. Suggest a split only if the page has a second reader task.

## Source rules

Every technical claim must trace to a source. In order of preference:

1. The generated help for the target release: `app/_includes/kong-harnesses/help/<command>/`.
2. The changelog: `app/_changelogs/kong-harnesses.json`.
3. A PRD, a design document, or source code that the user gives you.
4. A page on the release branch that states the claim. Cite that page, and still list the claim for the SME.

Check each of these against the help:

- Every flag and argument exists, has the spelling the help uses, and is complete (required arguments present).
- Exit codes and their meaning.
- What a command checks, changes, or reports. Do not write that `doctor` checks something unless the help or the source says so.
- Warnings that the help gives, such as a cost warning on a flag. Carry them over.

Trim first, then check the claims that are left. If you cannot trace a claim, keep it in the draft and list it for the user under "Claims for the SME to check", with the file and line. Do not invent a source, and do not drop the claim without saying so.

The generated help does not describe most `doctor` checks or most error messages. If the user gives you the CLI source code, cite the file and function for these claims. Copy error messages for an errors table word for word from the source.
