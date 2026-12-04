# generate-gateway-config-risks

Copies the Kong Gateway configuration risk rules from a local `kong-ee` checkout into
`app/_config-risks/gateway/config-risks.json`.

Kong Gateway generates the rules file in `kong-ee` and a test there fails when the committed file
drifts from the generator, so the file has a fixed shape and one correct set of bytes. This tool
copies those bytes. It does no parsing into a new document, no re-serialization, no sorting, and no
filtering, so the result can be compared to the upstream file with `cmp`.

## Upstream source

| Item | Value |
|------|-------|
| Repository | `Kong/kong-ee` |
| File | `autodoc/config_risk/config-risks.json` |
| Branch | `feat/conf_risk_docs`, and `master` once the export merges |

The file is written by `autodoc/config_risk/generate.lua` and is 11753 bytes with 9 rules at the time
of writing. `master` did not carry the export when this tool was added, so a checkout of `master`
fails until that upstream change merges.

## Usage

From the root of this repository:

```sh
node tools/generate-gateway-config-risks/run.js --path /path/to/kong-ee
```

| Argument | Default | Description |
|----------|---------|-------------|
| `--path` | `../kong-ee` | Path to your `kong-ee` checkout, resolved from the current directory. An absolute path works. |
| `--source` | `autodoc/config_risk/config-risks.json` | The rules file inside the `--path` checkout. |

The tool writes one file, always at the same path:

```
app/_config-risks/gateway/config-risks.json
```

The path has no version and no product segment. The tool creates `app/_config-risks/gateway/` when it
does not exist, and it prints the absolute path of both the source it read and the destination it
wrote.

The tool has no dependencies, so there is no `npm install` and no `npm ci` step before it runs.

## Reviewing the result

The copy is byte-exact, so any upstream change shows up as a diff of exactly the bytes that changed:

```sh
cmp app/_config-risks/gateway/config-risks.json /path/to/kong-ee/autodoc/config_risk/config-risks.json
```

No output from `cmp` means the two files are identical. Commit the changed file with the tool run.

## When the tool fails

The tool exits with status 1, writes nothing, and names the absolute path it tried:

- The source file does not exist. The message names the full path, so a wrong `--path` and a checkout
  on a branch without the export read differently.
- The source file is not valid JSON, for example a truncated file or the Lua generator itself. The
  tool parses the source before the write, so an existing `config-risks.json` keeps its previous
  contents.

```sh
node tools/generate-gateway-config-risks/run.js --path /path/to/kong-ee --source autodoc/config_risk/generate.lua
# The configuration risk rules at /path/to/kong-ee/autodoc/config_risk/generate.lua are not valid JSON: ...
# status 1
```

## Automation

The workflow `.github/workflows/generate-gateway-config-risks.yml` runs this tool in CI. Dispatch it
by hand from the Actions tab or with `gh`:

```sh
gh workflow run generate-gateway-config-risks.yml --repo Kong/developer.konghq.com \
  -f dev_site_base_branch=main
```

| Input | Default | Description |
|-------|---------|-------------|
| `kong_ee_branch` | `master` | The `Kong/kong-ee` branch to read the rules file from. |
| `dev_site_base_branch` | none, required | The base branch of the pull request, for example `main`. |
| `source_path` | `autodoc/config_risk/config-risks.json` | The rules file inside the `kong-ee` checkout. |

The workflow checks out `Kong/kong-ee` at `kong_ee_branch`, runs the tool with `--path kong-ee`, and
opens a pull request when the file changed. The pull request is limited to `app/_config-risks/`, so
it cannot change anything else. When the file matches the committed copy, the workflow reports that
no changes were detected and opens no pull request.

`kong-ee` `master` must carry `autodoc/config_risk/config-risks.json` before the default run
succeeds. Until that export merges, pass the branch that has it:

```sh
gh workflow run generate-gateway-config-risks.yml --repo Kong/developer.konghq.com \
  -f kong_ee_branch=feat/conf_risk_docs -f dev_site_base_branch=main
```

The workflow is manual dispatch only. It does not run on a schedule.
