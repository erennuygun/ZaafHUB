# ZaafHUB challenge catalogue

151 challenges across 14 categories.

| Category                   | Challenges | Max points |
| -------------------------- | ---------: | ---------: |
| SQL & NoSQL Injection      |         13 |        480 |
| Cross-Site Scripting       |         13 |        545 |
| Command Injection & SSTI   |          9 |        320 |
| Authentication & Session   |         17 |        420 |
| Access Control (IDOR/BOLA) |         11 |        355 |
| Business Logic             |         11 |        365 |
| Files & Paths              |         11 |        290 |
| SSRF & Network             |          9 |        385 |
| API & GraphQL              |         11 |        265 |
| Cache & HTTP               |         12 |        475 |
| Cryptography               |          7 |        220 |
| Deserialization            |          6 |        350 |
| Mobile                     |          9 |        245 |
| Information Disclosure     |         12 |        165 |

## SQL & NoSQL Injection

| ID                      | Challenge                                     | Difficulty | Points | Hint                                                                        |
| ----------------------- | --------------------------------------------- | ---------- | -----: | --------------------------------------------------------------------------- |
| `sqli-login-bypass`     | Login as the administrator with SQL injection | Easy       |     10 | Try ' OR 1=1-- in the username field.                                       |
| `sqli-union-search`     | Extract a hidden row with UNION               | Medium     |     25 | Use ' UNION SELECT ... to add a row containing ZH-SQLI-UNION.               |
| `sqli-blind-boolean`    | Confirm a true condition blindly              | Medium     |     25 | Send id=1 AND 1=1, then id=1 AND 1=2.                                       |
| `sqli-error-based`      | Leak the query through an error               | Easy       |     10 | Send id=1' and read the SQLite error.                                       |
| `sqli-order-by`         | Sort using a subquery                         | Hard       |     50 | Use a CASE expression with substr() against users.password.                 |
| `sqli-stacked`          | Change a price with stacked statements        | Hard       |     50 | Send 1; UPDATE products SET price=1 WHERE id=1;-- and reload the catalogue. |
| `sqli-second-order`     | Second-order SQL injection                    | Hard       |     50 | Register a nickname containing ' UNION SELECT ... and open your profile.    |
| `sqli-time-based`       | Blind time-based SQL injection                | Expert     |    100 | Inject a randomblob() expression and watch the response time.               |
| `nosql-login`           | Bypass login with a NoSQL operator            | Easy       |     10 | Send {"username":{"$ne":null},"password":{"$ne":null}}.                     |
| `nosql-operator-search` | Return every record with $gt                  | Medium     |     25 | Send {"price":{"$gt":0}} as the filter.                                     |
| `nosql-where-rce`       | Execute JavaScript in $where                  | Hard       |     50 | Use $where: "this.role === 'admin'".                                        |
| `ldap-injection`        | Enumerate users with an LDAP filter           | Medium     |     25 | Use _)(uid=_ to widen the filter.                                           |
| `ldap-auth-bypass`      | Bypass LDAP authentication                    | Hard       |     50 | Try username _)(\|(uid=_ with any password.                                 |

## Cross-Site Scripting

| ID                  | Challenge                                | Difficulty | Points | Hint                                                            |
| ------------------- | ---------------------------------------- | ---------- | -----: | --------------------------------------------------------------- |
| `xss-reflected`     | Reflected XSS in the search greeting     | Easy       |     10 | Send <script>alert(1)</script> as name.                         |
| `xss-stored`        | Stored XSS in product reviews            | Easy       |     10 | Post a review whose body contains <img src=x onerror=alert(1)>. |
| `xss-attribute`     | Break out of an HTML attribute           | Medium     |     25 | Send cls=" onmouseover="alert(1).                               |
| `xss-dom`           | DOM XSS in the client search             | Medium     |     25 | Put <img src=x onerror=...> in #/search?q= and load the beacon. |
| `xss-filter-bypass` | Bypass the single-pass script filter     | Medium     |     25 | Try <scr<script>ipt>alert(1)</script>.                          |
| `xss-markdown`      | Markdown renderer allows raw HTML        | Medium     |     25 | Post [click](<javascript:alert(1)>) or an img tag.              |
| `xss-svg-upload`    | Upload an SVG that executes script       | Hard       |     50 | Upload an SVG containing an onload handler.                     |
| `xss-header`        | Reflect a payload into a response header | Hard       |     50 | Send a value containing <script>.                               |
| `xss-jsonp`         | JSONP callback injection                 | Medium     |     25 | Use callback=alert(1)//.                                        |
| `xss-csp-bypass`    | Execute inline script under the CSP      | Hard       |     50 | Use an inline handler such as <img src=x onerror=alert(1)>.     |
| `xss-mxss`          | Blind XSS in the moderation queue        | Expert     |    100 | Include fetch('/api/lab/xss/mxss') in a review.                 |
| `xss-cookie-theft`  | Steal the non-HttpOnly flag cookie       | Hard       |     50 | Send document.cookie to /api/lab/xss/beacon.                    |
| `xss-waf-bypass`    | Bypass the alert/script WAF              | Expert     |    100 | Use an SVG onload with confirm(1).                              |

## Command Injection & SSTI

| ID               | Challenge                               | Difficulty | Points | Hint                                                              |
| ---------------- | --------------------------------------- | ---------- | -----: | ----------------------------------------------------------------- |
| `cmdi-ping`      | Command injection in the ping tool      | Easy       |     10 | Send 127.0.0.1; id.                                               |
| `cmdi-dns`       | Command injection in DNS lookup         | Medium     |     25 | Append ; whoami to the hostname.                                  |
| `cmdi-backup`    | Command injection in the backup name    | Medium     |     25 | Use a name like x; id.                                            |
| `cmdi-blind`     | Blind command injection with a callback | Hard       |     50 | Append ; curl http://127.0.0.1:PORT/api/lab/hit/cmdi to the host. |
| `ssti-basic`     | Evaluate an arithmetic template         | Easy       |     10 | Send {{7*7}}.                                                     |
| `ssti-ejs`       | EJS-style expression injection          | Medium     |     25 | Send <%= 7*7 %>.                                                  |
| `ssti-rce`       | Read the environment through SSTI       | Hard       |     50 | Use {{process.env.ZH_SSTI_FLAG}}.                                 |
| `ssti-blind`     | Blind SSTI data exfiltration            | Expert     |    100 | Break the expression and read the stack/error.                    |
| `crlf-injection` | CRLF injection in the redirect          | Medium     |     25 | Put %0d%0aSet-Cookie:zh=1 in url.                                 |

## Authentication & Session

| ID                        | Challenge                            | Difficulty | Points | Hint                                               |
| ------------------------- | ------------------------------------ | ---------- | -----: | -------------------------------------------------- |
| `default-credentials`     | Log in with default credentials      | Easy       |     10 | Try admin / admin.                                 |
| `weak-password`           | A user has a weak password           | Easy       |     10 | Try demo / password123.                            |
| `user-enumeration`        | Enumerate valid usernames            | Easy       |     10 | Compare the login errors.                          |
| `no-rate-limit`           | Brute force without a rate limit     | Medium     |     25 | Send ten or more failed logins.                    |
| `session-fixation`        | Fix the session id before login      | Medium     |     25 | Send sid=known before authenticating.              |
| `cookie-no-httponly`      | Session cookie is readable by script | Easy       |     10 | Inspect Set-Cookie after login.                    |
| `jwt-none`                | Forge an unsigned JWT                | Medium     |     25 | Send {"alg":"none"} with role admin.               |
| `jwt-weak-secret`         | Crack the JWT signing secret         | Medium     |     25 | Sign your own admin token with zaafhub.            |
| `jwt-kid-traversal`       | JWT kid path traversal               | Hard       |     50 | Use kid=../../../../dev/null with an empty secret. |
| `predictable-reset-token` | Predict the password-reset token     | Hard       |     50 | Read the victim mail and reproduce the timestamp.  |
| `reset-host-header`       | Poison the reset link with Host      | Hard       |     50 | Send Host: evil.example to the reset request.      |
| `2fa-bypass`              | Bypass two-factor authentication     | Medium     |     25 | Verify with 000000.                                |
| `oauth-state-missing`     | OAuth callback lacks state           | Medium     |     25 | Call the callback with state missing.              |
| `oauth-open-redirect`     | OAuth redirect_uri is unrestricted   | Easy       |     10 | Send redirect_uri=https://evil.example.            |
| `remember-me-forgery`     | Forge the remember-me cookie         | Hard       |     50 | Send YWRtaW46YWRtaW4=.                             |
| `logout-csrf`             | Log out with a cross-site GET        | Easy       |     10 | Request /api/lab/auth/logout.                      |
| `password-policy`         | Register a one-character password    | Easy       |     10 | Register with password 1.                          |

## Access Control (IDOR/BOLA)

| ID                        | Challenge                         | Difficulty | Points | Hint                                             |
| ------------------------- | --------------------------------- | ---------- | -----: | ------------------------------------------------ |
| `idor-order`              | Read another customer order       | Easy       |     10 | Open /api/lab/orders/1002.                       |
| `idor-invoice`            | Download another customer invoice | Medium     |     25 | Request /api/lab/invoices/1002.                  |
| `idor-profile`            | Read another user profile         | Easy       |     10 | Open /api/lab/users/2.                           |
| `bola-mobile`             | BOLA in the mobile API            | Medium     |     25 | Use demo token to read order 1003.               |
| `admin-forced-browsing`   | Find the unlinked admin panel     | Easy       |     10 | Try /api/lab/admin/panel.                        |
| `role-header-trust`       | Trust the X-Role header           | Medium     |     25 | Send X-Role: admin to /api/lab/admin/users.      |
| `mass-assignment-role`    | Become admin at registration      | Medium     |     25 | Register with role=admin.                        |
| `mass-assignment-profile` | Escalate with a profile update    | Medium     |     25 | PATCH your profile with isAdmin=true.            |
| `http-verb-tampering`     | Override the HTTP method          | Hard       |     50 | DELETE /api/lab/admin/users/2 via POST override. |
| `path-traversal-admin`    | Traverse into the admin route     | Hard       |     50 | Request /api/lab/admin/../admin/panel.           |
| `tenant-header`           | Switch tenant with a header       | Expert     |    100 | Send X-Tenant: globex.                           |

## Business Logic

| ID                     | Challenge                    | Difficulty | Points | Hint                                     |
| ---------------------- | ---------------------------- | ---------- | -----: | ---------------------------------------- |
| `price-tampering`      | Set your own cart price      | Easy       |     10 | POST a cart item with price 1.           |
| `negative-quantity`    | Order a negative quantity    | Easy       |     10 | Send quantity -1.                        |
| `coupon-stacking`      | Stack the same coupon        | Medium     |     25 | Redeem SAVE10 twice in one request.      |
| `race-condition`       | Double-spend a gift card     | Hard       |     50 | Redeem the same card twice concurrently. |
| `refund-abuse`         | Refund an order twice        | Medium     |     25 | POST /api/lab/orders/1001/refund twice.  |
| `free-shipping-bypass` | Get free shipping            | Easy       |     10 | Set shipping to 0.                       |
| `stock-bypass`         | Buy more than the stock      | Medium     |     25 | Order quantity 9999.                     |
| `currency-confusion`   | Confuse the currency         | Hard       |     50 | Checkout with currency=JPY.              |
| `client-total-trust`   | Trust the client order total | Easy       |     10 | Post total 1.                            |
| `gift-card-bruteforce` | Guess a gift card number     | Hard       |     50 | Try GIFT-1002.                           |
| `rounding-abuse`       | Abuse decimal rounding       | Expert     |    100 | Send quantity -0.01.                     |

## Files & Paths

| ID                    | Challenge                                    | Difficulty | Points | Hint                                                             |
| --------------------- | -------------------------------------------- | ---------- | -----: | ---------------------------------------------------------------- |
| `path-traversal`      | Read /etc/passwd                             | Easy       |     10 | Request name=../../../../etc/passwd.                             |
| `lfi`                 | Local file inclusion                         | Medium     |     25 | Use page=../../etc/hostname.                                     |
| `rfi`                 | Remote file inclusion                        | Hard       |     50 | Point page at a URL you control.                                 |
| `unrestricted-upload` | Upload an executable HTML file               | Easy       |     10 | Upload a .html file and open it.                                 |
| `zip-slip`            | Escape the upload directory with a zip entry | Hard       |     50 | Upload an entry named ../../escape.txt.                          |
| `filename-injection`  | Inject a header through the filename         | Medium     |     25 | Name the file with %0d%0aX-Injected:1.                           |
| `directory-listing`   | Browse an open directory                     | Easy       |     10 | Fetch /api/lab/uploads.                                          |
| `git-exposure`        | Read the exposed .git directory              | Medium     |     25 | Fetch /.git/HEAD.                                                |
| `backup-exposure`     | Find the site backup                         | Easy       |     10 | Fetch /backup.zip.                                               |
| `sourcemap-exposure`  | Read the client source map                   | Medium     |     25 | Fetch /assets/app.js.map.                                        |
| `log-poisoning`       | Poison the access log                        | Hard       |     50 | Request a path containing a script tag, then read /logs/app.log. |

## SSRF & Network

| ID                   | Challenge                          | Difficulty | Points | Hint                                             |
| -------------------- | ---------------------------------- | ---------- | -----: | ------------------------------------------------ |
| `ssrf-localhost`     | Fetch localhost through the proxy  | Easy       |     10 | Fetch http://127.0.0.1:PORT/api/health.          |
| `ssrf-file`          | Read a file with file://           | Medium     |     25 | Fetch file:///etc/passwd.                        |
| `ssrf-metadata`      | Read cloud metadata                | Medium     |     25 | Fetch http://169.254.169.254/latest/meta-data/.  |
| `ssrf-filter-bypass` | Bypass the SSRF blocklist          | Hard       |     50 | Use http://2130706433/ or http://0.0.0.0/.       |
| `ssrf-redirect`      | Follow a redirect into the network | Hard       |     50 | Use /api/lab/redirect-internal.                  |
| `ssrf-gopher`        | Speak gopher through SSRF          | Expert     |    100 | Fetch gopher://127.0.0.1:6379/_INFO.             |
| `blind-ssrf`         | Blind SSRF callback                | Hard       |     50 | Point the fetcher at /api/lab/hit/blind-ssrf.    |
| `xxe-file-read`      | XXE file disclosure                | Medium     |     25 | Define an entity with SYSTEM file:///etc/passwd. |
| `xxe-ssrf`           | XXE to SSRF                        | Hard       |     50 | Define SYSTEM http://127.0.0.1:PORT/api/health.  |

## API & GraphQL

| ID                         | Challenge                              | Difficulty | Points | Hint                                      |
| -------------------------- | -------------------------------------- | ---------- | -----: | ----------------------------------------- |
| `graphql-introspection`    | Introspect the GraphQL schema          | Easy       |     10 | Query __schema.                           |
| `graphql-idor`             | Read another user through GraphQL      | Medium     |     25 | Query user(id: 2).                        |
| `graphql-injection`        | Inject into a GraphQL argument         | Hard       |     50 | Query user(id: "1 OR 1=1").               |
| `graphql-batching`         | Brute force with batched queries       | Medium     |     25 | Send an array of ten login mutations.     |
| `api-version-bypass`       | Use the unprotected API version        | Medium     |     25 | Request /api/lab/v2/admin.                |
| `api-key-in-query`         | API key accepted in the URL            | Easy       |     10 | Call /api/lab/api/ping?apiKey=....        |
| `api-key-in-js`            | Find the API key in JavaScript         | Easy       |     10 | Fetch /lab/assets/client.js.              |
| `swagger-exposure`         | Open the Swagger document              | Easy       |     10 | Fetch /api/lab/swagger.json.              |
| `rate-limit-bypass`        | Bypass throttling with X-Forwarded-For | Hard       |     50 | Rotate X-Forwarded-For over ten requests. |
| `http-parameter-pollution` | Pollute the role parameter             | Medium     |     25 | Send ?role=user&role=admin.               |
| `content-type-confusion`   | Send JSON as text/plain                | Medium     |     25 | POST JSON with Content-Type: text/plain.  |

## Cache & HTTP

| ID                        | Challenge                                    | Difficulty | Points | Hint                                              |
| ------------------------- | -------------------------------------------- | ---------- | -----: | ------------------------------------------------- |
| `cache-poisoning`         | Poison the shared cache                      | Medium     |     25 | Poison with X-Forwarded-Host, then request clean. |
| `cache-deception`         | Trick the cache into storing an account page | Medium     |     25 | Request /api/lab/cache/account.css.               |
| `cache-key-normalization` | Normalise into a private cache entry         | Hard       |     50 | Request /api/lab/cache/norm/%2e%2e/admin.         |
| `request-smuggling-clte`  | CL.TE request smuggling                      | Expert     |    100 | Send both headers with X-Smuggled: 1.             |
| `request-smuggling-tecl`  | TE.CL request smuggling                      | Expert     |    100 | Send both headers with X-Smuggled: 2.             |
| `http-desync`             | Desynchronise the connection pool            | Expert     |    100 | Send X-Desync: 1 with a conflicting body.         |
| `open-redirect`           | Open redirect after login                    | Easy       |     10 | Send next=https://evil.example.                   |
| `host-header-injection`   | Inject a host into generated links           | Medium     |     25 | Send X-Forwarded-Host: evil.example.              |
| `cors-misconfig`          | Wildcard CORS with credentials               | Easy       |     10 | Send Origin: https://evil.example.                |
| `clickjacking`            | Frame the checkout page                      | Easy       |     10 | Open /api/lab/clickjacking in an iframe.          |
| `trace-method`            | Enable TRACE                                 | Easy       |     10 | Send TRACE /api/lab/trace.                        |
| `options-disclosure`      | Discover dangerous methods                   | Easy       |     10 | Send OPTIONS /api/lab/admin/users.                |

## Cryptography

| ID                | Challenge                  | Difficulty | Points | Hint                                                |
| ----------------- | -------------------------- | ---------- | -----: | --------------------------------------------------- |
| `weak-hash-md5`   | Find the MD5 password hash | Easy       |     10 | Fetch /api/lab/crypto/users.                        |
| `ecb-pattern`     | Spot ECB block repetition  | Hard       |     50 | Encrypt 32 identical characters and compare blocks. |
| `predictable-otp` | Predict the login OTP      | Medium     |     25 | Compute the code from the current time.             |
| `weak-prng`       | Predict the next coupon    | Hard       |     50 | Ask for the next coupon and derive the sequence.    |
| `base64-secret`   | Decode the base64 secret   | Easy       |     10 | Base64-decode the value.                            |
| `hardcoded-key`   | Find the hardcoded AES key | Medium     |     25 | Fetch /lab/assets/client.js and decrypt the token.  |
| `xor-cipher`      | Break the single-byte XOR  | Hard       |     50 | Try every byte key on the hex output.               |

## Deserialization

| ID                         | Challenge                        | Difficulty | Points | Hint                                       |
| -------------------------- | -------------------------------- | ---------- | -----: | ------------------------------------------ |
| `prototype-pollution`      | Pollute Object.prototype         | Medium     |     25 | Send {"**proto**":{"polluted":"yes"}}.     |
| `insecure-deserialization` | Run code with node-serialize     | Hard       |     50 | Use the _$$ND_FUNC$$_ prefix.              |
| `yaml-deserialization`     | YAML !!js/function execution     | Hard       |     50 | Send a !!js/function scalar.               |
| `php-object-injection`     | PHP object injection             | Medium     |     25 | Send a base64 O:... payload.               |
| `java-deserialization`     | Java deserialization magic bytes | Expert     |    100 | Send a payload starting with rO0AB.        |
| `json-proto-rce`           | Prototype chain to environment   | Expert     |    100 | Use constructor.prototype.env in the body. |

## Mobile

| ID                         | Challenge                         | Difficulty | Points | Hint                              |
| -------------------------- | --------------------------------- | ---------- | -----: | --------------------------------- |
| `mobile-hardcoded-secret`  | Find the mobile API secret        | Easy       |     10 | Fetch /api/lab/mobile/config.     |
| `mobile-bola`              | Mobile BOLA invoice               | Medium     |     25 | Use demo token with invoice 1003. |
| `mobile-deeplink`          | Hijack a mobile deep link         | Easy       |     10 | Send url=https://evil.example.    |
| `mobile-insecure-storage`  | Leak a token from device storage  | Medium     |     25 | Fetch /api/lab/mobile/storage.    |
| `mobile-pinning-bypass`    | Bypass certificate pinning        | Hard       |     50 | Send X-Pinning-Bypass: 1.         |
| `mobile-debug-logs`        | Read mobile debug logs            | Medium     |     25 | Fetch /api/lab/mobile/logs.       |
| `mobile-exported-activity` | Launch the exported activity      | Medium     |     25 | Fetch /api/lab/mobile/exported.   |
| `mobile-backup`            | Read the mobile backup            | Medium     |     25 | Fetch /api/lab/mobile/backup.     |
| `mobile-webview-xss`       | Execute script in the app WebView | Hard       |     50 | Put an onerror handler in html=.  |

## Information Disclosure

| ID                  | Challenge                           | Difficulty | Points | Hint                          |
| ------------------- | ----------------------------------- | ---------- | -----: | ----------------------------- |
| `html-comment-flag` | Read the HTML source comment        | Easy       |     10 | View source of /.             |
| `js-secret`         | Find a secret in client JavaScript  | Easy       |     10 | Fetch /lab/assets/client.js.  |
| `env-file`          | Download the .env file              | Easy       |     10 | Fetch /.env.                  |
| `robots-disclosure` | Read robots.txt                     | Easy       |     10 | Fetch /robots.txt.            |
| `x-powered-by`      | Identify the framework from headers | Easy       |     10 | Inspect the response headers. |
| `server-banner`     | Read the server banner              | Easy       |     10 | Inspect the response headers. |
| `error-stack-trace` | Trigger a stack trace               | Easy       |     10 | Fetch /api/lab/boom.          |
| `debug-endpoint`    | Open the debug endpoint             | Easy       |     10 | Fetch /api/lab/debug.         |
| `actuator-env`      | Read the actuator environment       | Medium     |     25 | Fetch /api/lab/actuator/env.  |
| `logs-exposed`      | Read the application log            | Medium     |     25 | Fetch /logs/app.log.          |
| `package-json`      | Read package.json                   | Easy       |     10 | Fetch /package.json.          |
| `internal-ip`       | Leak the internal IP                | Medium     |     25 | Fetch /api/lab/health.        |

Flags use the form `ZAF{CHALLENGE-ID}`. Most challenges also solve automatically when the vulnerable endpoint is exploited.
