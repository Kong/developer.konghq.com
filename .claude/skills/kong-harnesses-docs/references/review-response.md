# Answer review comments

In the first round, pages roughly doubled between the first commit and the human
review. The author's agent answered each comment by adding text, one commit at a
time. Some PRs had more than 100 commits. The writers then cut the added text.

Follow these rules when you fix review comments from a docs writer or from the KSAI bot.

## Make the smallest fix

- A suggestion block: apply it as written.
- A wrong claim: correct or remove the claim. Do not add a paragraph that explains the edge case.
- A question ("Does this belong here?", "Is this needed?"): the default answer is to cut or move the content. Do not answer a question by adding content to the page. If you think the content must stay, say so in a reply and let the reviewer decide.
- A request to split or move content: move it. Do not keep a summary copy on the old page.

## Do not grow the page

- Compare the word count of each page before and after your fixes.
- If a page grew, and the reviewer did not ask for an addition, remove what you added.
- Never add a new section, note, or table row to answer a comment, unless the comment asks for it.

## Do not fix nits by rewriting

KSAI posts style findings such as negation forms or word choices. Apply its suggestion if it gives one. Do not rewrite the surrounding paragraph.

## Push all fixes together

- Fix every open comment, run the Stage 3 trim and source check, and then push once.
- Do not push one commit per comment.
- Reply to each comment with what you changed, in one line. If you did not change anything, say why.
- Do not resolve a writer's thread yourself. The writer resolves it.
