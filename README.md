# Fenceplan

Fenceplan is a mobile timber fence planner for carpenters and installers. Enter bay widths in millimetres to see a front elevation and total coverage, excluding posts.

Drafts stay in the current tab across refreshes. Starting again replaces the draft. Material estimates are on the [roadmap](https://github.com/suanTech/fenceplan/issues/1).

## Run locally

From the repository root, use nvm to install the Node.js version in [`.nvmrc`](.nvmrc).

```sh
nvm install
npm ci
npm run dev
```

Open the Vite URL and select **Try example**. Set **Bay 2** to `2250` and press Enter. Coverage should change from **4,500 mm to 4,650 mm**.

## Verify changes

Stop the dev server first. Browser installation is a one-time step.

```sh
npx playwright install --with-deps chromium webkit
npm run verify
```

Local runs replace `artifacts/latest/index.html`. CI skips screenshots.

## Contributing

Start with a failing Playwright journey. Link the issue in the PR, mirror its browser IDs in [`e2e/criteria.json`](e2e/criteria.json) and use `prove` for each visible outcome. Keep styles in [`src/lib/ui`](src/lib/ui).
