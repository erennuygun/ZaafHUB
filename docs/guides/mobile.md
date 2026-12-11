# Mobile case guides

These guides reveal the findings. Start in the storefront if you want to identify each issue first. Screenshots show the English web interface and use generated demo data.

- [Sensitive Data in Local Storage](#mobile-01)
- [Sensitive Data in Device Backups](#mobile-02)
- [Sensitive Data in Application Logs](#mobile-03)
- [Hardcoded Encryption Key](#mobile-04)
- [Insecure Encryption Mode](#mobile-05)
- [Client-Only Authorization](#mobile-06)
- [Unverified Biometric Assertion](#mobile-07)
- [Missing Reauthentication](#mobile-08)
- [Disabled TLS Certificate Validation](#mobile-09)
- [Endpoint Identity Policy Drift](#mobile-10)
- [Unvalidated Deep Link Targets](#mobile-11)
- [Overexposed Android Component](#mobile-12)
- [Unrestricted WebView Bridge](#mobile-13)
- [Sensitive Content in App Snapshots](#mobile-14)
- [Unsupported OS Version Policy](#mobile-15)
- [Missing Dependency Security Updates](#mobile-16)
- [Unsafe Parsing of External Input](#mobile-17)
- [Integrity Signal Treated as Authorization](#mobile-18)
- [Excessive Analytics Collection](#mobile-19)
- [Missing User Control Over Data](#mobile-20)

<a id="mobile-01"></a>

## Sensitive Data in Local Storage

**MOBILE-01** · [OWASP MASVS · MASVS-STORAGE-1](https://mas.owasp.org/MASVS/) · beginner

### Where to look

Open **Service activity → Mobile → Activity → Offline app data**. Read the captured observation before choosing a control.

![Offline app data activity record](../images/cases/mobile-01.jpg)

### Evidence

A local data inventory lists reusable credentials in an ordinary application key-value store.

### Recommended control

Store necessary credentials in platform secure storage and remove unnecessary copies.

### Verify the fix

Inspect the app storage inventory after sign-in and logout. Sensitive values are absent from ordinary storage.

<a id="mobile-02"></a>

## Sensitive Data in Device Backups

**MOBILE-02** · [OWASP MASVS · MASVS-STORAGE-2](https://mas.owasp.org/MASVS/) · beginner

### Where to look

Open **Service activity → Mobile → Activity → Application backup rules**. Read the captured observation before choosing a control.

![Application backup rules activity record](../images/cases/mobile-02.jpg)

### Evidence

A backup review includes an offline support record containing account data.

### Recommended control

Exclude sensitive data from backup and minimize local copies.

### Verify the fix

A backup fixture retains restorable preferences and excludes support records and credentials.

<a id="mobile-03"></a>

## Sensitive Data in Application Logs

**MOBILE-03** · [OWASP MASVS · MASVS-STORAGE-2](https://mas.owasp.org/MASVS/) · beginner

### Where to look

Open **Service activity → Mobile → Activity → Support diagnostics**. Read the captured observation before choosing a control.

![Support diagnostics activity record](../images/cases/mobile-03.jpg)

### Evidence

A diagnostic bundle includes authentication headers and full API response bodies.

### Recommended control

Allowlist essential diagnostic fields and redact credentials before writing logs.

### Verify the fix

An exported support report keeps error codes and timings while excluding tokens and private response bodies.

<a id="mobile-04"></a>

## Hardcoded Encryption Key

**MOBILE-04** · [OWASP MASVS · MASVS-CRYPTO-2](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Offline encryption**. Read the captured observation before choosing a control.

![Offline encryption activity record](../images/cases/mobile-04.jpg)

### Evidence

The package inspection record shows the same encryption key is distributed in every app build.

### Recommended control

Use device-specific keys managed through the platform keystore.

### Verify the fix

Two installs use independent keys. The app package and exported settings contain no usable key material.

<a id="mobile-05"></a>

## Insecure Encryption Mode

**MOBILE-05** · [OWASP MASVS · MASVS-CRYPTO-1](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Local document encryption**. Read the captured observation before choosing a control.

![Local document encryption activity record](../images/cases/mobile-05.jpg)

### Evidence

A cryptographic inventory reports an encryption mode with no authenticity protection for stored records.

### Recommended control

Use a vetted authenticated encryption implementation and manage nonces according to its requirements.

### Verify the fix

Valid records decrypt. A modified ciphertext fails authentication and yields no plaintext.

<a id="mobile-06"></a>

## Client-Only Authorization

**MOBILE-06** · [OWASP MASVS · MASVS-AUTH-1](https://mas.owasp.org/MASVS/) · beginner

### Where to look

Open **Service activity → Mobile → Activity → Mobile billing action**. Read the captured observation before choosing a control.

![Mobile billing action activity record](../images/cases/mobile-06.jpg)

### Evidence

The app hides an action when its local role claim is standard, while the service checks only that the request has a session.

### Recommended control

Authorize the action on the server using the authenticated actor and object.

### Verify the fix

Changing local display state cannot alter the server decision. Only an authorized actor can complete the action.

<a id="mobile-07"></a>

## Unverified Biometric Assertion

**MOBILE-07** · [OWASP MASVS · MASVS-AUTH-2](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Sensitive action unlock**. Read the captured observation before choosing a control.

![Sensitive action unlock activity record](../images/cases/mobile-07.jpg)

### Evidence

A server-side sensitive decision relies on a success boolean reported by the mobile UI.

### Recommended control

Use platform-bound authentication and a verifiable challenge for server-side decisions.

### Verify the fix

The server verifies fresh proof of authentication. A standalone boolean cannot authorize the action.

<a id="mobile-08"></a>

## Missing Reauthentication

**MOBILE-08** · [OWASP MASVS · MASVS-AUTH-3](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Account recovery changes**. Read the captured observation before choosing a control.

![Account recovery changes activity record](../images/cases/mobile-08.jpg)

### Evidence

A user can replace a recovery factor immediately after resuming a long-lived session.

### Recommended control

Require recent authentication or an appropriate step-up before changing critical factors.

### Verify the fix

Ordinary reads continue within the session. A sensitive factor change requires fresh verification.

<a id="mobile-09"></a>

## Disabled TLS Certificate Validation

**MOBILE-09** · [OWASP MASVS · MASVS-NETWORK-1](https://mas.owasp.org/MASVS/) · beginner

### Where to look

Open **Service activity → Mobile → Activity → Production API client**. Read the captured observation before choosing a control.

![Production API client activity record](../images/cases/mobile-09.jpg)

### Evidence

A release build contains a network configuration that accepts certificates outside its trust policy.

### Recommended control

Use platform trust validation with no release debug overrides.

### Verify the fix

The release client accepts the approved certificate and rejects the invalid-certificate fixture.

<a id="mobile-10"></a>

## Endpoint Identity Policy Drift

**MOBILE-10** · [OWASP MASVS · MASVS-NETWORK-2](https://mas.owasp.org/MASVS/) · advanced

### Where to look

Open **Service activity → Mobile → Activity → Controlled service endpoints**. Read the captured observation before choosing a control.

![Controlled service endpoints activity record](../images/cases/mobile-10.jpg)

### Evidence

The app uses a strict endpoint identity policy for one service but routes an equivalent sensitive flow to a client with a weaker policy.

### Recommended control

Apply the same validated endpoint identity policy to every controlled service client and plan key rotation.

### Verify the fix

Every sensitive route enforces the intended identity policy. A planned rotation retains service access.

<a id="mobile-11"></a>

## Unvalidated Deep Link Targets

**MOBILE-11** · [OWASP MASVS · MASVS-PLATFORM-1](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Document routing**. Read the captured observation before choosing a control.

![Document routing activity record](../images/cases/mobile-11.jpg)

### Evidence

An incoming app link selects a document and a review mode before an access decision has been made.

### Recommended control

Validate and normalize navigation parameters and authorize the target independently.

### Verify the fix

Approved links resolve to permitted targets. Unexpected modes and unauthorized documents are denied.

<a id="mobile-12"></a>

## Overexposed Android Component

**MOBILE-12** · [OWASP MASVS · MASVS-PLATFORM-1](https://mas.owasp.org/MASVS/) · advanced

### Where to look

Open **Service activity → Mobile → Activity → Platform component routing**. Read the captured observation before choosing a control.

![Platform component routing activity record](../images/cases/mobile-12.jpg)

### Evidence

The component inventory lists an external entry point to a screen intended for internal use.

### Recommended control

Restrict component export and verify caller and resource permissions for intentional entry points.

### Verify the fix

The internal flow still launches. Untrusted external callers cannot open protected screens.

<a id="mobile-13"></a>

## Unrestricted WebView Bridge

**MOBILE-13** · [OWASP MASVS · MASVS-PLATFORM-2](https://mas.owasp.org/MASVS/) · advanced

### Where to look

Open **Service activity → Mobile → Activity → In-app document viewer**. Read the captured observation before choosing a control.

![In-app document viewer activity record](../images/cases/mobile-13.jpg)

### Evidence

A document viewer creates a native bridge for pages whose origin is not verified.

### Recommended control

Expose a narrow bridge only to approved origins and validate each operation.

### Verify the fix

Trusted content uses allowed methods. Untrusted content has no bridge access.

<a id="mobile-14"></a>

## Sensitive Content in App Snapshots

**MOBILE-14** · [OWASP MASVS · MASVS-PLATFORM-3](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → App switcher**. Read the captured observation before choosing a control.

![App switcher activity record](../images/cases/mobile-14.jpg)

### Evidence

A background snapshot contains the full contents of a sensitive document.

### Recommended control

Mask sensitive screens when the app leaves the foreground.

### Verify the fix

The active user can read the document. Background snapshots omit protected content.

<a id="mobile-15"></a>

## Unsupported OS Version Policy

**MOBILE-15** · [OWASP MASVS · MASVS-CODE-1](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Release platform support**. Read the captured observation before choosing a control.

![Release platform support activity record](../images/cases/mobile-15.jpg)

### Evidence

Build metadata allows an OS release missing platform protections required by the app threat model.

### Recommended control

Set and periodically review a minimum platform version appropriate to the threat model.

### Verify the fix

Supported platforms install and run. Unsupported platform fixtures are rejected or receive a clear upgrade path.

<a id="mobile-16"></a>

## Missing Dependency Security Updates

**MOBILE-16** · [OWASP MASVS · MASVS-CODE-3](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Mobile dependency inventory**. Read the captured observation before choosing a control.

![Mobile dependency inventory activity record](../images/cases/mobile-16.jpg)

### Evidence

A release includes a dependency version that the maintenance policy has marked for replacement.

### Recommended control

Track dependency versions and enforce an update or an approved remediation before release.

### Verify the fix

The dependency inventory is produced from the release build and its findings are resolved or reviewed.

<a id="mobile-17"></a>

## Unsafe Parsing of External Input

**MOBILE-17** · [OWASP MASVS · MASVS-CODE-4](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Offline import file**. Read the captured observation before choosing a control.

![Offline import file activity record](../images/cases/mobile-17.jpg)

### Evidence

The import pipeline starts processing client-provided records before checking their schema or size.

### Recommended control

Validate type, shape and resource budgets before decoding records into application state.

### Verify the fix

Valid import fixtures succeed. Invalid and oversized records leave the existing app state intact.

<a id="mobile-18"></a>

## Integrity Signal Treated as Authorization

**MOBILE-18** · [OWASP MASVS · MASVS-RESILIENCE-2](https://mas.owasp.org/MASVS/) · advanced

### Where to look

Open **Service activity → Mobile → Activity → Device integrity decision**. Read the captured observation before choosing a control.

![Device integrity decision activity record](../images/cases/mobile-18.jpg)

### Evidence

An app integrity status provided by the client grants access to a feature that has no independent server permission check.

### Recommended control

Validate integrity evidence separately and enforce user and resource authorization on the server.

### Verify the fix

An approved integrity result never grants a privilege absent from the actor account.

<a id="mobile-19"></a>

## Excessive Analytics Collection

**MOBILE-19** · [OWASP MASVS · MASVS-PRIVACY-1](https://mas.owasp.org/MASVS/) · beginner

### Where to look

Open **Service activity → Mobile → Activity → Mobile analytics**. Read the captured observation before choosing a control.

![Mobile analytics activity record](../images/cases/mobile-19.jpg)

### Evidence

An analytics payload includes precise device attributes that are unnecessary to measure the product event.

### Recommended control

Collect only necessary attributes and audit SDK defaults and destinations.

### Verify the fix

The measurement still works on a reduced event schema. Unneeded identifiers are excluded.

<a id="mobile-20"></a>

## Missing User Control Over Data

**MOBILE-20** · [OWASP MASVS · MASVS-PRIVACY-4](https://mas.owasp.org/MASVS/) · intermediate

### Where to look

Open **Service activity → Mobile → Activity → Optional telemetry preferences**. Read the captured observation before choosing a control.

![Optional telemetry preferences activity record](../images/cases/mobile-20.jpg)

### Evidence

A preference switch changes the UI, but telemetry continues to be queued after it is turned off.

### Recommended control

Enforce the preference where events are captured and sent, including outstanding queued events.

### Verify the fix

Opt-out stops optional events from being queued or sent while preserving core usage.
