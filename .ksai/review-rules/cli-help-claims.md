# CLI claims checked against the generated help

Applies to pages that describe a CLI whose `--help` output the repo syncs into `app/_includes/<tool>/help/`, for example `app/_includes/kong-harnesses/help/`. Skip a page that runs no command of a tool with a help folder. This is a pilot rule. Comment only on changed lines. Silence is the default.

Before you comment, read the help file for the command, in `app/_includes/<tool>/help/<command>/index.md` or `app/_includes/<tool>/help/<command>/<subcommand>.md`. These files are outside the diff. Read them anyway.

## Always flag

Each finding cites the changed line and the help file line that contradicts it, as `file:line`.

- **Unknown flag or subcommand.** A command or prose names a flag or subcommand that the help for that command does not list. If a flag in the help matches, suggest that flag.
- **Missing required argument.** A command block omits an argument that the help shows as required, such as `profile import <source>`. Suggest the complete command.
- **Contradicted behavior.** The page says that a command does something, and its help says that it does not. For example, the page says `setup` skips a client whose route check fails, but the `profile activate` help says Claude Code only warns. Cite both lines.
- **Wrong exit code or default.** The page gives an exit code, a default value, or an accepted value that the help contradicts.
- **Dropped warning.** The page tells the reader to use a flag, but it leaves out the warning that the help gives for that flag. Examples are cost, data loss, or a change outside the profile. Suggest one sentence with the warning.

## Raise as a question, never a suggestion

- **Behavior the help does not describe.** The page says that a command checks, changes, or reports something specific. Neither the help nor another repo page says so. Ask where the claim comes from. Post at most one such question per PR, and list the other lines in it.

## Do not flag

- If the repo has no help file for a command, do not flag its flags. The released help can be newer than the repo copy.
- Differences in the order of flags.
- Placeholders such as `PROFILE_NAME` in place of a value.
- Text inside the help includes themselves. They are generated.
- An accepted value, such as a `--client` value, that the help on another branch lists differently. Check only against the help on the PR's base branch.
