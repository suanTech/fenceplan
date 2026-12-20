---
name: verify-fenceplan
description: Verify a Fenceplan PR against its GitHub acceptance IDs with real mobile and desktop browsers, screenshots and traces.
---

Work from the exact proposed revision in a clean checkout. Record the SHA and linked issues. Never edit product files or global agent settings while verifying.

1. Compare every linked issue's browser criteria with e2e/criteria.json. Report missing or changed criteria as blockers.
2. Follow the clean install and browser setup in README.md. Run npm run verify. Do not exclude browser projects, silence failures or mark skipped work as complete.
3. Open the new report, follow each screenshot link and inspect the actual state against its assertion. Check clipped controls, viewport overflow, obscured errors, units, totals and mismatches between form and drawing. Verify the browser's phone and desktop evidence independently. Check the intentional probe captured a failed assertion, trace and screenshot.
4. For any edits to copy, storage or export, verify the actual values or files in addition to the screen. Reproduce breaker findings in the browser.
5. Report one line per issue ID and viewport with result and evidence link. Leave any missing proof or unresolved defect unchecked. Keep human field observations separate. Do not change issues or merge a PR.
