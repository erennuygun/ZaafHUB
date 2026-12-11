# Validation

- `npm test` runs unit tests, provider routing checks, pairing/revocation checks and the full challenge suite.
- The challenge suite (`scripts/verify-challenges.mjs`) sends real HTTP requests for all 151 challenges and asserts the final score is `151/151`.
- Playwright covers the dashboard, challenge board, flag submission, DOM XSS beacon, storefront review flow and the mobile viewport.
- Expo's export command builds iOS and Android bundles.
- `npm run typecheck` covers the API, web and mobile workspaces.
