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

## UI styling

Run `npm run dev` and open `/showcase` to inspect the controls. Production returns 404 for this route.

Keep stylesheets, Tailwind utilities, SVG paint and DOM styling in `src/lib/ui/`. Use typed props and snippets to compose controls elsewhere. Pass explicit props when forwarding data from a route or feature. The rule rejects opaque spreads because they can forward classes and styles. The only CSS import allowed outside UI is a side-effect import of `src/lib/ui/theme.css` in `src/routes/+layout.svelte`.

`npm run lint` checks application syntax, scans for misplaced stylesheets and runs paired boundary fixtures. The Tailwind check uses the pinned compiler to recognize utility tokens in script strings. It can also flag ordinary words that are valid utility names. Runtime-generated strings and indirect DOM access are outside the reach of static checks.
