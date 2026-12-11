# ZaafHUB

**ZaafHUB** is a deliberately vulnerable web + mobile storefront for security training. It looks like a small shop; behind the scenes it ships **151 challenges across 14 categories**, from reflected XSS and SQL injection to BOLA, SSTI, SSRF, JWT forgery, cache poisoning, request smuggling, deserialization and mobile-specific bugs.

Every challenge is a real endpoint, has a difficulty and point value, and is verified automatically. A full write-up with screenshots is in [`docs/writeup.md`](docs/writeup.md); the complete catalogue is in [`docs/CHALLENGES.md`](docs/CHALLENGES.md).

![ZaafHUB dashboard](docs/writeup/01-dashboard.png)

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

## What is inside

- **Dashboard & challenge board** — category progress, difficulty filters, hints, flag submission.
- **Playground** — ready-made forms for SQL login, search, XSS, ping, SSTI, SSRF, file reader, LDAP, NoSQL, XXE, JWT and GraphQL.
- **Store** — catalogue, review wall with stored XSS, client-trusted cart.
- **Search** — a real `innerHTML` DOM XSS sink.
- **Mobile app** — Expo client with hardcoded secrets, insecure storage, debug logs, exported activity, BOLA, backup exposure and WebView XSS.
- **Scoring** — `x-player` header or cookie, persistent progress, live scoreboard.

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

Flags use the form `ZAF{CHALLENGE-ID}`. Most challenges solve automatically when the bug fires.

## Mobile companion

```sh
npm run mobile:ios
# or
npm run mobile:android
```

Generate a pairing code from **Mobile** in the web console, then enter it in the Expo app. The iOS simulator uses `http://127.0.0.1:8790`; the Android emulator uses `http://10.0.2.2:8790`.

## Validate

```sh
npm test                 # unit tests + all 151 challenge exploits
npm run test:challenges  # only the 151-challenge suite
npm run typecheck
npx playwright install chromium
npm run test:e2e
npm run docs:writeup     # refresh write-up screenshots
npm run docs:challenges  # regenerate docs/CHALLENGES.md
```

`npm test` must end with:

```text
Solved 151/151 (151 checks)
```

## Notes

This app is intentionally insecure. Run it on localhost or an isolated network only. Do not expose `/.env`, `/.git`, logs or the debug endpoints to the internet.
