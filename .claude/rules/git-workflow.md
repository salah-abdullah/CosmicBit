# Git Workflow

## Commit messages

Follow the existing history (Conventional Commits, optional scope):

```
<type>(<scope>): <description>

<optional body>
```

Types: feat, fix, refactor, docs, chore, perf, style. Examples from this repo: `feat(settings): add full settings page ...`, `fix(satellites): fallback to stations.txt ...`, `chore: set dev server port to 4000`.

## Branches and checks

- The main branch is `main`.
- Before committing, run `npm run lint`, `npm test` and `npm run build` and confirm they succeed (CI runs the same three).
- Don't commit `package-lock.json` or `vite.config.ts` changes unless they are part of the task.

## Pull requests

1. Review the full commit history, not just the latest commit.
2. Use `git diff main...HEAD` to see all changes.
3. Write a summary and a manual test plan (e.g. which routes to open and what to verify on the globe).
4. Push with `-u` if the branch is new.
