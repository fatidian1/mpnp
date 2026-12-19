# mpnp

CLI bridge and TypeScript library translating `npm` and `npx` invocations into `pnpm` equivalents (`npm` `12.2.3` -> `pnpm` `^12.30.1`, Node `>=22`).

Targets are sourced from [package.json](package.json) and exposed via [src/config/index.ts](src/config/index.ts).

## Installation & Usage

```bash
pnpm add -g @fatidian1/mpnp
```

Installs `npm` and `npx` shims into your global `pnpm` bin directory. Inspect any translation without executing it via `MPNP_DRY_RUN=1`:

```bash
MPNP_DRY_RUN=1 npm install lodash -D
# [mpnp dry-run] pnpm add lodash -D

MPNP_DRY_RUN=1 npm ci --omit=dev
# [mpnp dry-run] pnpm ci --prod

MPNP_DRY_RUN=1 npm explain react-native-vector-icons --json --force
# [mpnp dry-run] pnpm why react-native-vector-icons --json
```

## Non-Trivial Command Mappings

| npm Command / Aliases                                                  | Translation / Behavior                                                                                                     |
| :--------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| `install`, `i`, `add`, typo aliases                                    | `pnpm add <pkgs>` with arguments; `pnpm install` without arguments                                                         |
| `ci`, `clean-install`, `ic`, `install-clean`                           | `pnpm ci`                                                                                                                  |
| `uninstall`, `rm`, `r`, `remove`, `un`, `unlink`                       | `pnpm remove <pkgs>`; standalone `npm unlink` (no args) -> `pnpm unlink`                                                   |
| `explain`, `why`                                                       | `pnpm why`                                                                                                                 |
| `list`, `ls`, `ll`, `la`                                               | `pnpm list`; `ll`/`la` add `--long`; `--all`/`-a` -> `--depth=Infinity`                                                    |
| `link`, `ln`                                                           | `pnpm link`; adds `--global` when invoked without positional args                                                          |
| `dedupe`, `find-dupes`, `ddp`                                          | `pnpm dedupe` (`--dry-run` -> `--check`)                                                                                   |
| `audit` (`audit fix`)                                                  | `pnpm audit` (`fix` positional converted to `--fix`)                                                                       |
| `init`, `create`, `innit`                                              | `pnpm init` / `pnpm create <starter>`; `--scope=<org>` patches `package.json` `name` via `PostAction`                      |
| `exec`, `x` / `npx`                                                    | `npm exec`/`x`: local `pnpm exec`; `npx`: `pnpm dlx` by default, `pnpm exec` with `--no-install`                           |
| `diff`                                                                 | `git diff` (`-U`, `-w`, `--stat`, `--name-only`) to avoid collision with `/usr/bin/diff`                                   |
| `explore <pkg> [cmd]`                                                  | Resolves `node_modules/<pkg>` and runs command or interactive subshell                                                     |
| `install-test` (`it`), `install-ci-test` (`cit`, `sit`)                | Sequential `pnpm add` + `pnpm test` / `pnpm ci` + `pnpm test`, or direct `pnpm install-test`                               |
| `query <selector>`                                                     | Reads lockfile natively via `@pnpm/napi` (`filterLockfileByImporters`) and outputs JSON                                    |
| `cache clean\|add\|ls`                                                 | `pnpm store prune\|add\|status`                                                                                            |
| `patch [add] <pkg>`, `patch commit\|patch-commit <dir>`                | `pnpm patch <pkg>`, `pnpm patch-commit <dir>`                                                                              |
| `approve-scripts`, `deny-scripts`, `approve-builds`, `install-scripts` | `pnpm approve-builds` (`deny <pkg>` -> `!<pkg>`); `install-scripts ls\|list` -> `pnpm permissions list --capability=build` |
| `version` (`verison`)                                                  | Standalone prints `{ project, npm, pnpm, ...process.versions }` JSON; with args forwards `pnpm version`                    |
| `sbom`                                                                 | `pnpm sbom` (`--sbom-type` -> `--sbom-format`, defaults to `spdx`)                                                         |
| `run`, `run-script`, `rum`, `urn`, `test`, `t`, `tst`                  | Normalized to `pnpm run` / `pnpm test`; `start`, `stop`, `restart` forwarded as-is                                         |
| `trust`, `org`, `ogr`, `help-search`                                   | Blocked fast-fail (exit `1`) to prevent invoking unrelated host binaries (e.g. `/usr/bin/trust`)                           |

1:1 passthrough and alias commands: `outdated`, `prune`, `pkg`, `edit`, `pack`, `update` (`up`/`upgrade`/`u`), `view` (`info`/`show`/`v`), `search` (`s`/`se`/`find`), `owner` (`author`), `docs` (`home`), `bugs` (`issues`), `rebuild` (`rb`), `config` (`c`), `dist-tag` (`dist-tags`), `root`, `prefix`, `bin`, `publish`, `unpublish`, `help`, plus unrecognized npm subcommands forwarded verbatim.

## Flag Translations

Value-taking npm flags are extracted at build/test time from `@npmcli/config` via `#flags` ([flags.config.ts](flags.config.ts)) so the parser never guesses flag arity.

| npm Flag                                                                                      | pnpm Target / Action                                                                                                                                              |
| :-------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-w <name>`, `--workspace=<name>`                                                             | `--filter=<name>` (or `--filter`)                                                                                                                                 |
| `-ws`, `--workspaces`                                                                         | `-r`                                                                                                                                                              |
| `--prefix <dir>`                                                                              | `-C=<dir>` (or `-C`)                                                                                                                                              |
| `--cache <dir>`                                                                               | `--cache-dir=<dir>` (or `--cache-dir`)                                                                                                                            |
| `--searchlimit <n>`                                                                           | `--search-limit=<n>` (or `--search-limit`)                                                                                                                        |
| `--package-lock-only`                                                                         | `--lockfile-only`                                                                                                                                                 |
| `--legacy-peer-deps`                                                                          | `--no-strict-peer-dependencies`                                                                                                                                   |
| `--production`, `--omit=dev`                                                                  | `--prod`                                                                                                                                                          |
| `--omit=optional`                                                                             | `--no-optional`                                                                                                                                                   |
| `--save-dev`, `--save-optional`                                                               | `-D`, `-O`                                                                                                                                                        |
| `--save-exact`                                                                                | `-E`                                                                                                                                                              |
| `-q`, `--quiet` / `--verbose`                                                                 | `--loglevel=warn` / `--loglevel=debug`                                                                                                                            |
| `-f`, `--force`                                                                               | Dropped globally; kept as `--force` (`install`, `ci`, `publish`, `unpublish`, `install-test`, `install-ci-test`), `--yes` (`init`), `--no-git-checks` (`version`) |
| `-S`, `--save`, `--[no-]fund`, `--[no-]audit`, `--[no-]update-notifier`, `--[no-]description` | Dropped globally                                                                                                                                                  |

## Structure

```
flags.config.ts       # Build-time extraction of npm flags expecting a value
src/
├── cli/              # npm.ts & npx.ts binary entrypoints
├── config/           # Version targets sourced from #pkg
├── core/             # Parser, Command/CommandParam, CommandBuilder, ConverterRegistry, executor, defaults
├── converters/       # Domain command handlers & @pnpm/napi lockfile query
└── types/            # Shared enums and conversion/execution contracts
```

## Scripts

```bash
pnpm test             # Vitest suite
pnpm prepack          # Bundle dist/ + .d.mts via tsdown
pnpm type:check       # tsc --noEmit
pnpm lint             # oxlint
pnpm format:check     # oxfmt --check
pnpm dep:check        # knip
```

## Contributing & License

See [CONTRIBUTING.md](CONTRIBUTING.md).

[GitHub Sponsors](https://github.com/sponsors/fatidian1) · [Buy Me a Coffee](https://buymeacoffee.com/fatidian1) · MIT © [fatidian1](LICENSE)
