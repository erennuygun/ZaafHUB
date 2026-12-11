import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { STANDARDS, areaForCase } from '@zaafhub/shared';
import { CASES } from '../apps/api/dist/cases.js';
import { createApplication } from '../apps/api/dist/server.js';
import { captureWriteups } from './capture-writeups.mjs';

const dir = fileURLToPath(new URL('../docs/images/', import.meta.url));
const guides = new URL('../docs/guides/', import.meta.url);
const port = 18901;
const origin = `http://127.0.0.1:${port}`;
const server = createApplication({
  dataDirectory: ':memory:',
  port,
  webDirectory: fileURLToPath(new URL('../apps/web/dist', import.meta.url)),
});
let browser;
try {
  server.server.listen(port, '127.0.0.1');
  await once(server.server, 'listening');
  await mkdir(guides, { recursive: true });
  await mkdir(dir + 'cases', { recursive: true });
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  async function capture(path, heading, file) {
    await page.goto(origin + '/#' + path);
    await page.getByRole('heading', { name: heading, exact: true }).waitFor();
    await page.screenshot({ path: dir + file, type: 'jpeg', quality: 80, animations: 'disabled' });
  }

  await capture('/', 'Essentials for the way you work.', 'storefront.jpg');
  await page.getByRole('button', { name: 'Add Commuter Pack to cart' }).click();
  await capture('/cart', 'Cart', 'cart.jpg');
  await capture('/checkout', 'Checkout', 'checkout.jpg');
  await capture('/scoreboard', 'Scoreboard', 'scoreboard.jpg');
  await capture('/models', 'Provider settings', 'models.jpg');
  for (const { task } of CASES) await capture(`/case/${task.id}`, task.asset, `cases/${task.id}.jpg`);

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await mobile.goto(origin);
  await mobile.getByRole('heading', { name: 'Essentials for the way you work.', exact: true }).waitFor();
  await mobile.screenshot({
    path: dir + 'storefront-mobile.jpg',
    type: 'jpeg',
    quality: 84,
    animations: 'disabled',
  });

  for (const [file, trackTitles, tracks] of [
    ['web-api', 'Web and API', ['web', 'api']],
    ['mobile', 'Mobile', ['mobile']],
    ['ai', 'AI', ['ai']],
  ]) {
    const sections = CASES.filter(({ task }) => tracks.includes(task.track));
    let markdown = `# ${trackTitles} case guides\n\nThese guides reveal the findings. Start in the storefront if you want to identify each issue first. Screenshots show the English web interface and use generated demo data.\n\n`;
    markdown += sections.map(({ task }) => `- [${task.title}](#${task.id})`).join('\n') + '\n\n';
    for (const { task, control, verification } of sections) {
      const area = areaForCase(task.id);
      if (!area) throw new Error(`Missing area for ${task.id}`);
      const standard = STANDARDS[task.track];
      markdown += `<a id="${task.id}"></a>\n\n## ${task.title}\n\n`;
      markdown += `**${task.id.toUpperCase()}** · [${standard.name} · ${task.reference}](${standard.url}) · ${task.difficulty}\n\n`;
      markdown += `### Where to look\n\nOpen **Service activity → ${area.name} → Activity → ${task.asset}**. Read the captured observation before choosing a control.\n\n`;
      markdown += `![${task.asset} activity record](../images/cases/${task.id}.jpg)\n\n`;
      markdown += `### Evidence\n\n${task.evidence}\n\n### Recommended control\n\n${task.choices[control]}\n\n### Verify the fix\n\n${verification}\n\n`;
    }
    await writeFile(new URL(file + '.md', guides), markdown.trimEnd() + '\n');
  }
  await captureWriteups({ cases: CASES, page, origin, imageDirectory: dir, guides });
  console.log(`Captured ${CASES.length} case screenshots and generated three guides.`);
} finally {
  await browser?.close();
  await server.close();
}
