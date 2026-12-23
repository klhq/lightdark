# Contributing to @klhapp/theme

## Development Setup

Use Node 26, the version CI runs. The published package supports older versions: see `engines` in `package.json`.

```bash
git clone https://github.com/klhq/theme.git
cd theme
pnpm install
```

## Scripts

```bash
pnpm test            # Run test suite
pnpm test:coverage   # Run tests with coverage
pnpm lint            # Biome lint + format check
pnpm typecheck       # TypeScript typecheck
pnpm build           # Build ESM + CJS + d.ts
pnpm size            # Verify bundle size limits
```

## Browser tests

`e2e/` runs every adapter in real browsers, using the built package and several versions of each framework. The versions are listed in `e2e/frameworks.mjs`.

```bash
pnpm build
pnpm --dir e2e install
pnpm --dir e2e exec playwright install chromium firefox webkit
pnpm test:e2e                            # Every browser
pnpm test:e2e --project=webkit -g vue    # One browser, matching tests
```

CI runs them on Linux, Windows, and macOS, and loads the package on each supported Node version.

## Pull Requests

1. Keep `src/core/*` completely free of framework imports.
2. Add or update tests for every behavior change.
3. Make sure `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm size` all pass.
