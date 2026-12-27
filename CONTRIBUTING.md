# Contributing

Use Node.js 22 or newer. Run `npm ci`, `npx playwright install --with-deps chromium`,
`npm run lint`, `npm audit --audit-level=high`, and `npm test` before opening a pull request.
Include tests for behavior changes and update the README or changelog when appropriate.
Do not commit credentials or generated test artifacts.

For releases, update the version in `package.json` and the lockfile together, update
`CHANGELOG.md`, and open a pull request. After checks pass, create a matching `v`-prefixed
GitHub release. The publish workflow checks the tag, tests the installed package and its resolved
dependencies, and requires the `NPM_TOKEN` repository secret. Run `npm run test:package` locally
to perform the package install, audit, and smoke test.
