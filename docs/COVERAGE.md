# Coverage map

ZaafHUB is built as a full e-commerce application, not a list of demo buttons. Every finding below maps to a live HTTP endpoint, a real browser flow or the mobile client. The table shows the primary OWASP Top 10 (2021) and CWE families covered.

## OWASP Top 10 2021

| OWASP category                               | ZaafHUB examples                                                                                                                                | Findings |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------: |
| A01 Broken Access Control                    | IDOR orders/invoices/profiles, mobile BOLA, admin forced browsing, role header trust, mass assignment, tenant header, path traversal into admin |       11 |
| A02 Cryptographic Failures                   | MD5 passwords, AES-ECB, predictable OTP/PRNG, base64 “encryption”, hardcoded key, single-byte XOR, JWT weak secret                              |       10 |
| A03 Injection                                | SQL, blind/time-based SQL, NoSQL operators, `$where`, LDAP, command injection, SSTI, XXE, CRLF, log injection                                   |       35 |
| A04 Insecure Design                          | price tampering, negative quantity, coupon stacking, race condition, refund abuse, stock bypass, currency confusion, client-trusted total       |       11 |
| A05 Security Misconfiguration                | wildcard CORS, TRACE, directory listing, `.git`, `.env`, debug/actuator endpoints, stack traces, clickjacking, cache deception                  |       15 |
| A06 Vulnerable & Outdated Components         | exposed `package.json`, source maps, client bundle secrets, server banner                                                                       |        5 |
| A07 Identification & Authentication Failures | default credentials, weak password, user enumeration, no rate limit, session fixation, JWT none/kid, predictable reset, 2FA bypass, OAuth state |       17 |
| A08 Software & Data Integrity Failures       | prototype pollution, node-serialize, YAML `!!js/function`, PHP object injection, Java magic bytes, JSON prototype chain                         |        6 |
| A09 Security Logging & Monitoring Failures   | exposed access logs, mobile debug logs, log poisoning                                                                                           |        3 |
| A10 SSRF                                     | localhost, `file://`, cloud metadata, filter bypass, redirects, gopher, blind SSRF, XXE-to-SSRF                                                 |        9 |

## Beyond the Top 10

| Area                   | Examples                                                                                                                                            | Findings |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------: |
| XSS                    | reflected, stored, DOM, attribute, filter bypass, markdown, SVG upload, JSONP, CSP bypass, blind/mXSS, cookie theft, WAF bypass                     |       13 |
| Business logic         | see A04 plus gift-card brute force and rounding abuse                                                                                               |       11 |
| File handling          | traversal, LFI/RFI, unrestricted upload, zip slip, filename header injection, directory listing, backup/source map                                  |       11 |
| API security           | GraphQL introspection/IDOR/injection/batching, API version bypass, key in query/JS, Swagger, rate-limit bypass, HPP, content-type confusion         |       11 |
| Cache & HTTP           | cache poisoning, cache deception, key normalization, CL.TE, TE.CL, desync, open redirect, host header injection, CORS, clickjacking, TRACE, OPTIONS |       12 |
| Mobile                 | hardcoded secret, insecure storage, debug logs, backup, exported activity, pinning bypass, BOLA, deep link, WebView XSS                             |        9 |
| Information disclosure | HTML comment, JS secret, `.env`, robots, headers, stack trace, debug, actuator, logs, `package.json`, internal IP                                   |       12 |

## Realism notes

- **SQL injection is a real database injection.** The API uses an in-memory SQLite database. Login, search, lookup, blind, error-based, stacked and second-order queries are built with string concatenation.
- **Command injection and SSTI execute real shell commands and JavaScript expressions.**
- **XSS is rendered by the real storefront and mobile WebView**, not just returned as text.
- **SSRF performs a real server-side fetch**, including `file://` and loopback.
- **IDOR/BOLA read real seeded orders, invoices and profiles.**
- **Request smuggling and cache behaviour are modelled in-process.** The smuggling endpoint receives a real `Content-Length`/`Transfer-Encoding` conflict and uses `X-Smuggled` to mark which parser won; the cache is a real shared in-memory cache with a weak key.
- Upload endpoints accept JSON (`name`, `content`) for reproducibility; the resulting files are served by the app.

## What a scanner sees

The app exposes normal REST routes, HTML pages, cookies, JWT tokens, GraphQL, XML import, file endpoints and mobile routes. It is suitable for manual testing and for scanner comparison, but it is intentionally _not_ a one-request-per-bug target: the research desk gives no endpoint hints.

See [`CHALLENGES.md`](CHALLENGES.md) for the full finding list and [`SOLUTIONS.md`](SOLUTIONS.md) for reproduction notes.
