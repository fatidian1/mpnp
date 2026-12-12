# Contributing

## Verification

Run the full check suite before committing or opening a PR:

```bash
pnpm format:check && pnpm lint && pnpm type:check && pnpm test && pnpm dep:check && pnpm prepack
```

## Conventions

- **Conventional Commits** for all commit messages (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
- **Fail-Fast (Zero Fallbacks)**: Do not invent synthetic fallbacks or swallow errors silently. Pass supported flags cleanly or fail explicitly with a non-zero exit code.
- **Single Source of Truth**:
  - Target `npm`/`pnpm` compatibility versions come from `package.json` (`#pkg` -> [src/config/index.ts](src/config/index.ts)).
  - Value-taking npm flags come from `@npmcli/config` at compile/test time via `#flags` ([flags.config.ts](flags.config.ts) -> `FLAGS_WITH_ARGUMENT`). Do not maintain manual flag lists.
- **Tests**: Cover parser edge cases, domain converters, and flag translations in `tests/core/` and `tests/converters/`. Avoid source-string assertions or fake fallbacks.
