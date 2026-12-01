# Contributing

## Workflow

1. Branch from `main`: `feat/<topic>`, `fix/<topic>` or `chore/<topic>`.
2. Commit with [Conventional Commits](https://www.conventionalcommits.org): `<type>(<scope>): <description>`.
   Types: feat, fix, refactor, docs, chore, perf, style, test, ci, build, revert.
3. Open a pull request using the template. CI (lint, tests, build) must pass.
4. Squash-merge into `main`.

## Local checks

```bash
npm run lint
npm test
npm run build
```

Git hooks (husky) run lint-staged on staged files and validate the commit message. They are installed by `npm install`.

## Shortcuts

```bash
npm run branch -- feat/my-topic   # new branch from an up-to-date main
npm run pr                        # push and open a pull request (uses gh if logged in, else the browser)
```
