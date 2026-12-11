# Web and API case guides

These guides reveal the findings. Start in the storefront if you want to identify each issue first. Screenshots show the English web interface and use generated demo data.

- [Cross-Site Scripting (XSS)](#web-01)
- [SQL Injection](#web-02)
- [OS Command Injection](#web-03)
- [CRLF Injection](#web-04)
- [Local File Inclusion (LFI)](#web-05)
- [Remote File Inclusion (RFI)](#web-06)
- [Unrestricted File Upload](#web-07)
- [Path Traversal](#web-08)
- [LDAP Injection](#web-09)
- [Server-Side Template Injection (SSTI)](#web-10)
- [Cross-Site Request Forgery (CSRF)](#web-11)
- [Broken Access Control: HTTP 403 Bypass](#web-12)
- [HTTP Request Smuggling](#web-13)
- [Web Cache Deception](#web-14)
- [Web Cache Poisoning](#web-15)
- [Session Fixation](#web-16)
- [Unverified Release Manifest](#web-17)
- [Unpinned Build Dependencies](#web-18)
- [Missing Authentication Alerts](#web-19)
- [Fail-Open Authorization Errors](#web-20)
- [BOLA / IDOR: Invoice Ownership](#api-01)
- [Login Brute Force and Missing Rate Limiting](#api-02)
- [Mass Assignment of Role Fields](#api-03)
- [Excessive Data Exposure](#api-04)
- [Unbounded Report Generation](#api-05)
- [Broken Function-Level Authorization](#api-06)
- [Automation Abuse of Inventory Reservations](#api-07)
- [Server-Side Request Forgery (SSRF)](#api-08)
- [Overbroad CORS Configuration](#api-09)
- [Untracked Legacy API Version](#api-10)
- [Untrusted Third-Party API Responses](#api-11)
- [Refresh Token Replay](#api-12)

<a id="web-01"></a>

## Cross-Site Scripting (XSS)

**WEB-01** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · beginner

### Where to look

Open **Service activity → Product catalog → Activity → Product review renderer**. Read the captured observation before choosing a control.

![Product review renderer activity record](../images/cases/web-01.jpg)

### Evidence

The preview component inserts customer-controlled review text into an HTML context without an output boundary.

### Recommended control

Render plain text by default and sanitize any supported rich text with a narrow allowlist.

### Verify the fix

A markup-like fixture renders as text. Approved formatting survives in rich-text mode, and neither mode executes script.

<a id="web-02"></a>

## SQL Injection

**WEB-02** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · beginner

### Where to look

Open **Service activity → Product catalog → Activity → Product search**. Read the captured observation before choosing a control.

![Product search activity record](../images/cases/web-02.jpg)

### Evidence

The database trace identifies a query template that incorporates a value from the search form before parsing.

### Recommended control

Bind search values as query parameters and keep tenant scope in the query.

### Verify the fix

Two representative search values use the same parsed query structure. Only tenant-authorized records are returned.

<a id="web-03"></a>

## OS Command Injection

**WEB-03** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Integrations → Activity → Media conversion worker**. Read the captured observation before choosing a control.

![Media conversion worker activity record](../images/cases/web-03.jpg)

### Evidence

A worker builds a shell command from the selected conversion preset and user-supplied file metadata.

### Recommended control

Replace shell construction with a library call or a fixed executable with structured arguments and allowed presets.

### Verify the fix

A worker integration test captures the invocation. The executable and argument structure stay fixed for all supported presets.

<a id="web-04"></a>

## CRLF Injection

**WEB-04** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Product catalog → Activity → Download response headers**. Read the captured observation before choosing a control.

![Download response headers activity record](../images/cases/web-04.jpg)

### Evidence

The application places an untrusted display name into a response header before validating control characters.

### Recommended control

Use a structured header API and reject line breaks and other invalid control characters.

### Verify the fix

The response contains exactly the intended headers. Inputs with forbidden control characters are rejected before serialization.

<a id="web-05"></a>

## Local File Inclusion (LFI)

**WEB-05** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Product catalog → Activity → Receipt template selection**. Read the captured observation before choosing a control.

![Receipt template selection activity record](../images/cases/web-05.jpg)

### Evidence

The renderer resolves a local template path from a user-controlled selector.

### Recommended control

Map approved template IDs to fixed bundled templates on the server.

### Verify the fix

Every valid selector maps to a known template. Unknown selectors fail before any filesystem call.

<a id="web-06"></a>

## Remote File Inclusion (RFI)

**WEB-06** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Product catalog → Activity → Receipt rendering**. Read the captured observation before choosing a control.

![Receipt rendering activity record](../images/cases/web-06.jpg)

### Evidence

A legacy renderer permits a remotely loaded resource to enter the template execution path.

### Recommended control

Remove remote template execution and load only reviewed, bundled templates.

### Verify the fix

The renderer accepts only bundled template identifiers. Rendering never makes an outbound network request.

<a id="web-07"></a>

## Unrestricted File Upload

**WEB-07** · [OWASP Top 10:2025 · A02:2025](https://top10.owasp.org/2025/) · beginner

### Where to look

Open **Service activity → Product catalog → Activity → Profile attachments**. Read the captured observation before choosing a control.

![Profile attachments activity record](../images/cases/web-07.jpg)

### Evidence

The upload handler trusts filename extensions and serves uploaded bytes from the application origin.

### Recommended control

Validate decoded content and size, then store uploads with opaque keys on an isolated download origin.

### Verify the fix

A valid attachment is downloadable. A mismatched file is rejected, and uploaded content cannot execute on the app origin.

<a id="web-08"></a>

## Path Traversal

**WEB-08** · [OWASP Top 10:2025 · A01:2025](https://top10.owasp.org/2025/) · beginner

### Where to look

Open **Service activity → Product catalog → Activity → Product document export**. Read the captured observation before choosing a control.

![Product document export activity record](../images/cases/web-08.jpg)

### Evidence

A download route uses a client-supplied filename to resolve a path under its export directory.

### Recommended control

Resolve downloads from opaque object IDs and enforce containment at the storage boundary.

### Verify the fix

Allowed export IDs resolve to owned objects. Unmapped IDs and paths outside storage never reach file I/O.

<a id="web-09"></a>

## LDAP Injection

**WEB-09** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Accounts → Activity → Employee directory lookup**. Read the captured observation before choosing a control.

![Employee directory lookup activity record](../images/cases/web-09.jpg)

### Evidence

The authentication service inserts an account name into an LDAP filter using string composition.

### Recommended control

Use the directory SDK filter builder or context-specific LDAP filter escaping.

### Verify the fix

Directory requests keep the same filter structure for representative account names. Only intended identity attributes are queried.

<a id="web-10"></a>

## Server-Side Template Injection (SSTI)

**WEB-10** · [OWASP Top 10:2025 · A05:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Product catalog → Activity → Order email preview**. Read the captured observation before choosing a control.

![Order email preview activity record](../images/cases/web-10.jpg)

### Evidence

The preview path compiles user-editable copy as a template source with the application context attached.

### Recommended control

Compile only trusted templates and pass user copy as a data value.

### Verify the fix

The template identifier is fixed by the service. Template-like copy is displayed literally and cannot access application objects.

<a id="web-11"></a>

## Cross-Site Request Forgery (CSRF)

**WEB-11** · [OWASP Top 10:2025 · A01:2025](https://top10.owasp.org/2025/) · beginner

### Where to look

Open **Service activity → Accounts → Activity → Account settings**. Read the captured observation before choosing a control.

![Account settings activity record](../images/cases/web-11.jpg)

### Evidence

A cookie-authenticated state change does not verify request origin or a session-bound CSRF token.

### Recommended control

Require a session-bound CSRF token and an allowed origin for unsafe methods.

### Verify the fix

A same-origin settings update succeeds. An untrusted origin or missing token never mutates the account.

<a id="web-12"></a>

## Broken Access Control: HTTP 403 Bypass

**WEB-12** · [OWASP Top 10:2025 · A01:2025](https://top10.owasp.org/2025/) · advanced

### Where to look

Open **Service activity → Accounts → Activity → Admin route authorization**. Read the captured observation before choosing a control.

![Admin route authorization activity record](../images/cases/web-12.jpg)

### Evidence

The edge proxy can deny an admin route while an internal route alias reaches the same handler without a role decision.

### Recommended control

Enforce the role requirement at the handler and normalize routing consistently before access checks.

### Verify the fix

Every route alias reaches the same handler-level authorization rule and returns denial for a non-admin actor.

<a id="web-13"></a>

## HTTP Request Smuggling

**WEB-13** · [OWASP Top 10:2025 · A02:2025](https://top10.owasp.org/2025/) · advanced

### Where to look

Open **Service activity → Integrations → Activity → Proxy and upstream HTTP parser**. Read the captured observation before choosing a control.

![Proxy and upstream HTTP parser activity record](../images/cases/web-13.jpg)

### Evidence

The gateway and origin have inconsistent rules for accepting ambiguous request framing.

### Recommended control

Reject ambiguous framing on the first hop and align protocol parsing across the proxy chain.

### Verify the fix

An isolated protocol conformance suite confirms that invalid framing is rejected and both hops agree on accepted message boundaries.

<a id="web-14"></a>

## Web Cache Deception

**WEB-14** · [OWASP Top 10:2025 · A01:2025](https://top10.owasp.org/2025/) · advanced

### Where to look

Open **Service activity → Integrations → Activity → Authenticated account pages**. Read the captured observation before choosing a control.

![Authenticated account pages activity record](../images/cases/web-14.jpg)

### Evidence

The CDN can classify a personalized account response as static because its rule only matches a suffix.

### Recommended control

Make authenticated responses non-cacheable and match static caching rules only to dedicated assets.

### Verify the fix

Authenticated account responses are never stored or replayed across sessions. Public static assets remain cacheable.

<a id="web-15"></a>

## Web Cache Poisoning

**WEB-15** · [OWASP Top 10:2025 · A02:2025](https://top10.owasp.org/2025/) · advanced

### Where to look

Open **Service activity → Integrations → Activity → Shared CDN response cache**. Read the captured observation before choosing a control.

![Shared CDN response cache activity record](../images/cases/web-15.jpg)

### Evidence

A request attribute outside the cache key can change a response that the CDN marks as shared.

### Recommended control

Make shared responses independent of unkeyed input and key every required public variant.

### Verify the fix

Different approved variants do not share cached bodies. Untrusted attributes cannot influence reusable response content.

<a id="web-16"></a>

## Session Fixation

**WEB-16** · [OWASP Top 10:2025 · A07:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Accounts → Activity → Web sign-in**. Read the captured observation before choosing a control.

![Web sign-in activity record](../images/cases/web-16.jpg)

### Evidence

The session ID stays the same on both sides of the transition from anonymous browsing to sign-in.

### Recommended control

Rotate the session identifier after authentication and invalidate the pre-authentication session.

### Verify the fix

The signed-in browser receives a different session ID. The old ID remains unauthorized.

<a id="web-17"></a>

## Unverified Release Manifest

**WEB-17** · [OWASP Top 10:2025 · A08:2025](https://top10.owasp.org/2025/) · advanced

### Where to look

Open **Service activity → Integrations → Activity → Release deployment**. Read the captured observation before choosing a control.

![Release deployment activity record](../images/cases/web-17.jpg)

### Evidence

The deployment pipeline accepts an artifact manifest checksum from the same storage location as the artifact.

### Recommended control

Verify signed provenance or a digest from an independently trusted release registry.

### Verify the fix

A matching approved release deploys. An unsigned artifact or one from an unapproved builder fails before deployment.

<a id="web-18"></a>

## Unpinned Build Dependencies

**WEB-18** · [OWASP Top 10:2025 · A03:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Integrations → Activity → Dependency installation**. Read the captured observation before choosing a control.

![Dependency installation activity record](../images/cases/web-18.jpg)

### Evidence

Release builds resolve dependency versions differently even when the application source revision is unchanged.

### Recommended control

Build from a reviewed lockfile and enforce artifact integrity and provenance checks.

### Verify the fix

Repeated builds resolve the same dependency graph. A changed or untrusted artifact fails verification.

<a id="web-19"></a>

## Missing Authentication Alerts

**WEB-19** · [OWASP Top 10:2025 · A09:2025](https://top10.owasp.org/2025/) · intermediate

### Where to look

Open **Service activity → Accounts → Activity → Security monitoring**. Read the captured observation before choosing a control.

![Security monitoring activity record](../images/cases/web-19.jpg)

### Evidence

Login failures are counted for metrics but never become structured security events or alerts.

### Recommended control

Log redacted authentication events and alert on meaningful patterns.

### Verify the fix

A fixture burst produces one actionable alert with actor context and correlation identifiers. No password or token appears in the log.

<a id="web-20"></a>

## Fail-Open Authorization Errors

**WEB-20** · [OWASP Top 10:2025 · A10:2025](https://top10.owasp.org/2025/) · advanced

### Where to look

Open **Service activity → Accounts → Activity → Authorization service outage**. Read the captured observation before choosing a control.

![Authorization service outage activity record](../images/cases/web-20.jpg)

### Evidence

A timeout in the permission client follows the same application branch as an allowed decision.

### Recommended control

Treat an unavailable authorization decision as denial and handle the dependency failure explicitly.

### Verify the fix

A dependency timeout yields a safe denial or service error. It never opens the protected object.

<a id="api-01"></a>

## BOLA / IDOR: Invoice Ownership

**API-01** · [OWASP API Security Top 10:2023 · API1:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · beginner

### Where to look

Open **Service activity → Checkout and billing → Activity → Invoice details**. Read the captured observation before choosing a control.

![Invoice details activity record](../images/cases/api-01.jpg)

### Evidence

The invoice repository lookup has an invoice key but no tenant predicate. The list route correctly filters by tenant.

### Recommended control

Bind each invoice read to the authenticated tenant and object permission.

### Verify the fix

A tenant can read its own invoice. Every other-tenant invoice lookup returns denial without object data.

<a id="api-02"></a>

## Login Brute Force and Missing Rate Limiting

**API-02** · [OWASP API Security Top 10:2023 · API2:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · beginner

### Where to look

Open **Service activity → Accounts → Activity → Sign-in API**. Read the captured observation before choosing a control.

![Sign-in API activity record](../images/cases/api-02.jpg)

### Evidence

A test report shows repeated failed password attempts are accepted at the same rate for a single account.

### Recommended control

Throttle authentication attempts using account and request signals, and monitor credential abuse.

### Verify the fix

A controlled fixture reaches the retry policy. A normal user can authenticate after the recovery interval, with no account-existence oracle.

<a id="api-03"></a>

## Mass Assignment of Role Fields

**API-03** · [OWASP API Security Top 10:2023 · API3:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · intermediate

### Where to look

Open **Service activity → Accounts → Activity → User profile update**. Read the captured observation before choosing a control.

![User profile update activity record](../images/cases/api-03.jpg)

### Evidence

A general profile update is bound to the persistence model, which also contains security role fields.

### Recommended control

Whitelist editable fields in a dedicated request model and isolate role changes.

### Verify the fix

Profile edits update allowed attributes. Security fields remain unchanged for a normal actor.

<a id="api-04"></a>

## Excessive Data Exposure

**API-04** · [OWASP API Security Top 10:2023 · API3:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · beginner

### Where to look

Open **Service activity → Accounts → Activity → Account detail serialization**. Read the captured observation before choosing a control.

![Account detail serialization activity record](../images/cases/api-04.jpg)

### Evidence

A response schema includes internal account metadata that the client never displays.

### Recommended control

Return an audience-specific response schema with field-level authorization.

### Verify the fix

The normal response contains every required public field and excludes internal metadata.

<a id="api-05"></a>

## Unbounded Report Generation

**API-05** · [OWASP API Security Top 10:2023 · API4:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · intermediate

### Where to look

Open **Service activity → Product catalog → Activity → Report export jobs**. Read the captured observation before choosing a control.

![Report export jobs activity record](../images/cases/api-05.jpg)

### Evidence

A request can select a very large reporting window and schedules multiple expensive jobs.

### Recommended control

Bound query size and execution time and enforce per-tenant job budgets.

### Verify the fix

An in-budget report completes. Oversized or concurrent excess requests are rejected before work is queued.

<a id="api-06"></a>

## Broken Function-Level Authorization

**API-06** · [OWASP API Security Top 10:2023 · API5:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · intermediate

### Where to look

Open **Service activity → Checkout and billing → Activity → Finance approval action**. Read the captured observation before choosing a control.

![Finance approval action activity record](../images/cases/api-06.jpg)

### Evidence

The client hides an approval action for standard users. The API handler verifies identity but never verifies the finance role.

### Recommended control

Authorize the finance action server-side against the actor, resource and workflow state.

### Verify the fix

A finance approver can approve an eligible request. Standard users receive denial and the record stays unchanged.

<a id="api-07"></a>

## Automation Abuse of Inventory Reservations

**API-07** · [OWASP API Security Top 10:2023 · API6:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · advanced

### Where to look

Open **Service activity → Checkout and billing → Activity → Stock reservations**. Read the captured observation before choosing a control.

![Stock reservations activity record](../images/cases/api-07.jpg)

### Evidence

Each reservation is individually authorized, but the workflow has no abuse control for repeated reservations from the same account.

### Recommended control

Enforce account-level reservation limits, expiry and abuse monitoring.

### Verify the fix

Normal reservations succeed. A fixture that exceeds the business rule is rejected without reserving excess stock.

<a id="api-08"></a>

## Server-Side Request Forgery (SSRF)

**API-08** · [OWASP API Security Top 10:2023 · API7:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · advanced

### Where to look

Open **Service activity → Integrations → Activity → Remote document import**. Read the captured observation before choosing a control.

![Remote document import activity record](../images/cases/api-08.jpg)

### Evidence

The importer accepts a client-supplied URL and runs in a worker with access to more destinations than the importer needs.

### Recommended control

Allow approved HTTPS destinations, validate redirect targets and enforce network egress restrictions.

### Verify the fix

The approved fixture imports successfully. Disallowed destinations are rejected before the network client is called.

<a id="api-09"></a>

## Overbroad CORS Configuration

**API-09** · [OWASP API Security Top 10:2023 · API8:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · intermediate

### Where to look

Open **Service activity → Integrations → Activity → Browser API access**. Read the captured observation before choosing a control.

![Browser API access activity record](../images/cases/api-09.jpg)

### Evidence

The CORS filter approves an origin using a loose string match and enables credentialed requests.

### Recommended control

Compare parsed origins against an exact allowlist and enable credentials only where necessary.

### Verify the fix

An approved origin receives the expected headers. Unknown or malformed origins never receive credentialed access headers.

<a id="api-10"></a>

## Untracked Legacy API Version

**API-10** · [OWASP API Security Top 10:2023 · API9:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · intermediate

### Where to look

Open **Service activity → Integrations → Activity → Public route inventory**. Read the captured observation before choosing a control.

![Public route inventory activity record](../images/cases/api-10.jpg)

### Evidence

The gateway still routes to a legacy API version that is absent from the service inventory and release checks.

### Recommended control

Inventory externally reachable routes and retire or apply current controls to legacy versions.

### Verify the fix

Deployment checks reconcile gateway routes with the inventory. Retired routes are unreachable.

<a id="api-11"></a>

## Untrusted Third-Party API Responses

**API-11** · [OWASP API Security Top 10:2023 · API10:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · advanced

### Where to look

Open **Service activity → Integrations → Activity → Shipping provider integration**. Read the captured observation before choosing a control.

![Shipping provider integration activity record](../images/cases/api-11.jpg)

### Evidence

A supplier response is consumed as internal data and used to update order state without schema validation.

### Recommended control

Validate external response shape, values and authority before updating local records.

### Verify the fix

A valid supplier response updates delivery status. Missing or out-of-contract data leaves order state unchanged.

<a id="api-12"></a>

## Refresh Token Replay

**API-12** · [OWASP API Security Top 10:2023 · API2:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) · advanced

### Where to look

Open **Service activity → Accounts → Activity → Session renewal**. Read the captured observation before choosing a control.

![Session renewal activity record](../images/cases/api-12.jpg)

### Evidence

A session refresh issues a replacement token, but older tokens remain valid until their original expiry.

### Recommended control

Rotate refresh tokens atomically and detect reuse across the token family.

### Verify the fix

The newest token renews once. A consumed token is rejected and reuse applies the configured family policy.
