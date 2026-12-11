import { mkdir, writeFile } from 'node:fs/promises';
import { STANDARDS, areaForCase } from '@zaafhub/shared';

// Investigation notes for the weaknesses requested for the storefront edition.
const investigation = {
  'web-01':
    'Follow the recorded review text into the preview component. The evidence identifies an HTML rendering context controlled by the review author. Check whether the rendering boundary treats that review as text, or applies a sanitizer when formatting is allowed.',
  'web-02':
    'Start at Product search and inspect the recorded database trace. The search term is incorporated into the query template before parsing. A bound parameter leaves the parsed structure stable as the search value changes. Tenant scoping is a separate check on the rows returned.',
  'api-01':
    'Compare the two recorded access paths. The invoice list is tenant-scoped, while the detail lookup accepts an invoice key without that predicate. The detail handler owns the permission decision regardless of how the list is filtered or how the identifier is generated.',
  'web-03':
    'Trace the media metadata from the worker input to the process boundary. In the record, metadata becomes part of a shell command string. The relevant evidence is the change from structured values to shell-interpreted text.',
  'web-04':
    'Inspect the response-header path for the proposed download name. The record says header serialization happens before control characters are checked. The regression assertion should count and compare the final response headers as seen by the client.',
  'web-05':
    'Identify which component resolves the template selector. Here, a renderer reads a local template whose path comes from an untrusted selector. Trace the selector into the loader and check whether its possible targets are limited to approved bundled templates.',
  'web-06':
    'Trace the resource from retrieval through rendering. The decisive detail is that the fetched content enters the template execution path. A remote fetch on its own is a different boundary, covered by the SSRF case.',
  'web-07':
    'Follow the attachment through intake, storage, and download. The case has two distinct observations: filename extensions are taken at face value, and uploaded bytes are served on the application origin. The fix has to cover both validation and where the file is delivered.',
  'web-08':
    'Identify the root directory that should contain exports and the operation that resolves the client-selected filename. The invariant to verify is containment at the actual storage boundary. This record is about resolving a download path. The LFI case follows a template loader.',
  'web-09':
    'Review how the account name enters the directory filter. The record points to string composition before LDAP parses the filter. An integration check should compare the filter structure for several account names and confirm that the intended identity lookup stays the same.',
  'web-10':
    'Separate the template source from data displayed by the template. The preview record shows the editor-supplied copy entering the compilation step. Confirm that the service chooses a fixed template and passes the copy as a data value.',
  'api-08':
    'Trace the import request from the supplied URL to the worker’s network client. The evidence shows the caller controlling the destination while the worker has broader network reach. Check both the application’s destination policy and the egress rule that limits the worker.',
  'web-11':
    'Start with the recorded account settings change. The browser’s session cookie identifies the account, while the record lacks a check that binds the action to an approved origin or session-bound token. A regression should compare both acceptance and whether account state changed.',
  'web-12':
    'Compare the proxy decision with the authorization decision inside the admin handler. A 403 on one route says that entry point denied access. Check that all mapped routes reach the same handler-level role decision for the same actor and action.',
  'api-02':
    'Read the repeated-login test summary and compare the response rate for one account across attempts. A healthy review separates normal sign-in behavior from the policy applied to repeated failures, then checks the recovery path and account-existence privacy.',
  'web-13':
    'Review the gateway and upstream parser decisions side by side. The key question is whether both hops agree on where each accepted message ends. Use the recorded conformance result and verify that ambiguous framing is rejected at the edge.',
  'web-14':
    'Compare the account response’s sensitivity with the CDN rule that classifies it as static. The concern is a shared cache storing personalized data. Check that the fix preserves caching for actual public assets while excluding every authenticated response.',
  'web-15':
    'List the attributes that can change the shared response and compare them with the cache key. The observation describes a response variant that the cache treats as interchangeable with others. Verify that approved public variants stay distinct and that untrusted attributes have no effect on the reusable body.',
};

export async function captureWriteups({ cases, page, origin, imageDirectory, guides }) {
  const selected = Object.entries(investigation).map(([id, notes]) => {
    const item = cases.find(({ task }) => task.id === id);
    const area = areaForCase(id);
    if (!item || !area) throw new Error(`Missing write-up case or product area: ${id}`);
    return { ...item, area, notes };
  });
  const output = imageDirectory + 'writeups/';
  await mkdir(output, { recursive: true });
  await page.goto(origin);

  const photographed = new Set();
  for (const { task, area, control, verification } of selected) {
    // Use the same discovery path as a reader. Each completion is a control selection in an in-memory workspace.
    const utility = page.getByRole('navigation', { name: 'Training and settings' });
    await utility.getByRole('link', { name: 'Service activity', exact: true }).click();
    await page.locator(`a[href="#/workspace/${area.id}"]`).click();
    await page.getByRole('button', { name: 'Activity', exact: true }).click();
    const record = page.locator(`a[href="#/case/${task.id}"]`);
    await record.waitFor();
    if (!photographed.has(area.id)) {
      await page.getByRole('main').screenshot({
        path: output + `activity-${area.id}.jpg`,
        type: 'jpeg',
        quality: 82,
        animations: 'disabled',
      });
      photographed.add(area.id);
    }
    await record.click();
    await page.getByRole('heading', { name: task.asset, exact: true }).waitFor();
    await page.getByRole('radio', { name: task.choices[control], exact: true }).check();
    await page.getByRole('button', { name: 'Check control', exact: true }).click();
    await page.getByRole('heading', { name: task.title, exact: true }).waitFor();
    await page.getByText(verification, { exact: true }).waitFor();
    await page.getByRole('main').screenshot({
      path: output + `${task.id}-verified.jpg`,
      type: 'jpeg',
      quality: 82,
      animations: 'disabled',
    });
  }

  const lines = [
    '# ZaafHUB storefront vulnerability write-ups',
    '',
    'This report covers the 18 Web and API cases requested for the storefront. BOLA and IDOR share the invoice ownership case. Login brute force and missing rate limits share the sign-in API case.',
    '',
    'The storefront uses synthetic evidence records. The screenshots show how to locate each record, review the evidence, and complete the exercise by choosing the appropriate control. A **Control verified** result means the exercise accepted that choice. The regression check describes how a repaired implementation should behave.',
    '',
    '## Finding coverage',
    '',
    '| Finding | Case | Storefront area |',
    '| --- | --- | --- |',
    ...selected.map(
      ({ task, area }) =>
        `| [${task.title}](#${task.id}) | ${task.id.toUpperCase()} | [${area.name}](../images/writeups/activity-${area.id}.jpg) |`,
    ),
    '',
    '## Start from the storefront',
    '',
    '1. Open the local store at `http://127.0.0.1:8790/`.',
    '2. Select **Service activity** in the top navigation and open the area listed for the finding. The shop, cart, orders, and account pages also link to their related areas.',
    '3. Select **Activity**, open the named record, and read **Observed evidence**. The record title identifies the affected component. The finding name appears after the correct control is selected.',
    '',
    '![Product catalog activity records before identifying a finding](../images/writeups/activity-documents.jpg)',
    '',
    'Each section below includes the activity record before completion and the same record after the control was verified.',
    '',
  ];

  for (const { task, area, control, notes, verification } of selected) {
    const standard = STANDARDS[task.track];
    lines.push(
      `<a id="${task.id}"></a>`,
      '',
      `## ${task.title}`,
      '',
      `**${task.id.toUpperCase()}** · [${standard.name} · ${task.reference}](${standard.url})`,
      '',
      `**Where to look** · Service activity → ${area.name} → Activity → ${task.asset}`,
      '',
      `![${task.asset} with the finding name hidden](../images/cases/${task.id}.jpg)`,
      '',
      `**Observed evidence.** ${task.evidence}`,
      '',
      `**How to recognize the finding.** ${notes}`,
      '',
      `**Complete the case.** Select “${task.choices[control]}” and click **Check control**. The finding is recorded on the scoreboard.`,
      '',
      `![${task.title} after the control was verified](../images/writeups/${task.id}-verified.jpg)`,
      '',
      `**Regression check.** ${verification}`,
      '',
    );
  }
  lines.push(
    '## Remaining cases',
    '',
    'The 60-case library also covers session and release controls, API abuse and misconfiguration, mobile security controls, and AI risks. See the [complete Web and API guide](web-api.md), the [Mobile guide](mobile.md), and the [AI guide](ai.md).',
  );
  await writeFile(new URL('vulnerability-writeups.md', guides), lines.join('\n') + '\n');
  console.log(
    `Verified ${selected.length} requested cases through the storefront and generated the illustrated report.`,
  );
}
