# Fenceplan

Mobile fence planner for carpenters and installers. [Roadmap](https://github.com/suanTech/fenceplan/issues/1)

```sh
nvm use
npm ci
npx playwright install --with-deps chromium webkit
npm run dev
```

Start with a failing Playwright journey. Link the issue in the PR, mirror its browser IDs in `e2e/criteria.json` and use `prove` for each visible outcome. Keep styles in `src/lib/ui`.

Run `npm run verify` for lint, types, build and browser checks. CI runs browser assertions without screenshots or traces. Each local browser run captures screenshots and replaces `artifacts/latest/index.html`. The local probe deliberately fails to test failure reporting.
