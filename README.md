# ZaafHUB

**ZaafHUB** is a deliberately vulnerable e-commerce storefront for security training. It presents itself as **Northstar Supply**, a small home-goods shop with a real catalogue, product pages, reviews, bag, checkout, orders and account area. Hidden in the account area is a research desk with **151 findings across 14 categories**.

There is no challenge playground and no map: the storefront is the map. Flags are `ZAF{FINDING-ID}`. Most findings also confirm themselves automatically when the vulnerable behaviour fires.

- Full write-up with screenshots: [`docs/writeup.md`](docs/writeup.md)
- Finding catalogue: [`docs/CHALLENGES.md`](docs/CHALLENGES.md)
- Complete answer key: [`docs/SOLUTIONS.md`](docs/SOLUTIONS.md)
- OWASP / CWE coverage map: [`docs/COVERAGE.md`](docs/COVERAGE.md)

![Northstar Supply](docs/writeup/01-home.png)

## Quick start

Requires Node.js 24+ (Node 22.15 also works for local development).

```sh
npm ci
npm run build
npm start
```

Open <http://127.0.0.1:8790>. For hot reload:

```sh
npm run dev   # API :8790, web :5175
```

## The experience

- **Storefront** — editorial home page, category collections, product pages, reviews, search, bag, demo checkout, order history and account.
- **Research desk** — reached from the account page or footer. Shows findings, points, flag submission and the leaderboard. No hints, no endpoints.
- **Mobile app** — Expo client that looks and behaves like a shopping app, with its own hidden research section.
- **Scoring** — `x-player` header or cookie, persistent progress, live scoreboard.
- **Real API paths** — `/api/products`, `/api/auth/login`, `/api/orders/:id`, plus the same handlers under `/api/lab/...`.

### Categories

| Category                   |   # |
| -------------------------- | --: |
| SQL & NoSQL Injection      |  13 |
| Cross-Site Scripting       |  13 |
| Command Injection & SSTI   |   9 |
| Authentication & Session   |  17 |
| Access Control (IDOR/BOLA) |  11 |
| Business Logic             |  11 |
| Files & Paths              |  11 |
| SSRF & Network             |   9 |
| API & GraphQL              |  11 |
| Cache & HTTP               |  12 |
| Cryptography               |   7 |
| Deserialization            |   6 |
| Mobile                     |   9 |
| Information Disclosure     |  12 |

## Mobile companion

```sh
npm run mobile:ios
# or
npm run mobile:android
```

The iOS simulator uses `http://127.0.0.1:8790`; the Android emulator uses `http://10.0.2.2:8790`. The app browses the same catalogue and includes the research desk under **Account**.

## Validate

```sh
npm test                 # unit tests + all 151 findings
npm run test:challenges  # only the 151-finding suite
npm run typecheck
npx playwright install chromium
npm run test:e2e
npm run docs:writeup     # refresh write-up screenshots
npm run docs:challenges  # regenerate docs/CHALLENGES.md
npm run docs:solutions   # regenerate docs/SOLUTIONS.md
```

`npm test` must end with:

```text
Solved 151/151 (151 checks)
```

## Notes

This app is intentionally insecure. Run it on localhost or an isolated network only. Do not expose `/.env`, `/.git`, logs or the debug endpoints to the internet.
