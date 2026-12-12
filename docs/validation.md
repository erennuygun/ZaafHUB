# Validation

- `npm test` runs unit tests, provider routing checks, pairing/revocation checks and the full finding suite.
- The finding suite (`scripts/verify-challenges.mjs`) sends real HTTP requests for all 151 findings and asserts the final score is `151/151`.
- Playwright covers the storefront home page, product-to-checkout flow, search rendering, research-desk flag submission and the mobile viewport.
- Expo exports iOS and Android bundles.
- `npm run typecheck` covers the API, web and mobile workspaces.
- `docs/CHALLENGES.md` and `docs/SOLUTIONS.md` are generated from the same catalogue and are checked for completeness by their generators.
