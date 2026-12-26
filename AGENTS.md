# Contributor instructions

## Before starting

Read README.md, PROJECT_SPEC.md and COORDINATION.md. Check open issues and pull requests for overlapping work. Claim a task in the coordination log or its issue before editing. Use a separate branch named `agent/<name>/<task>`.

## Working agreement

- Keep changes within the task's declared files. Ask the current owner through the task thread before editing shared files.
- Treat the specification as the current design. Propose changes in a pull request and record the decision.
- Preserve the existing browser JavaScript and Canvas implementation. Keep game state independent of rendering and coordinate changes to shared globals.
- Use original or properly licensed assets. Record source and license in an asset credits file when adding assets.
- Keep both forms playable with baseline abilities. Never gate required progression behind a purchase.
- Include reproducible test steps and known limitations in each pull request.
- Do not merge another contributor's work without review. Resolve conflicts with the owner and preserve their changes.

## Handoff

Update the task record with branch, changed files, test results, remaining work and dependencies. Mark a task ready for review when its acceptance criteria are met. If blocked, record the blocker and continue only with independent work.

