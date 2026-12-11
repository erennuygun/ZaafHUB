import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHALLENGES } from '../apps/api/dist/lab/challenges.js';

const target = fileURLToPath(new URL('../docs/CHALLENGES.md', import.meta.url));
const categories = [...new Set(CHALLENGES.map((item) => item.category))];
const lines = [
  '# ZaafHUB challenge catalogue',
  '',
  `${CHALLENGES.length} challenges across ${categories.length} categories.`,
  '',
  '| Category | Challenges | Max points |',
  '| --- | ---: | ---: |',
  ...categories.map((category) => {
    const items = CHALLENGES.filter((item) => item.category === category);
    return `| ${category} | ${items.length} | ${items.reduce((sum, item) => sum + item.points, 0)} |`;
  }),
  '',
];

for (const category of categories) {
  const items = CHALLENGES.filter((item) => item.category === category);
  lines.push(
    `## ${category}`,
    '',
    '| ID | Challenge | Difficulty | Points | Hint |',
    '| --- | --- | --- | ---: | --- |',
  );
  for (const item of items) {
    lines.push(
      `| \`${item.id}\` | ${item.title} | ${item.difficulty} | ${item.points} | ${item.hint.replace(/\|/g, '\\|')} |`,
    );
  }
  lines.push('');
}
lines.push(
  'Flags use the form `ZAF{CHALLENGE-ID}`. Most challenges also solve automatically when the vulnerable endpoint is exploited.',
  '',
);
mkdirSync(fileURLToPath(new URL('../docs/', import.meta.url)), { recursive: true });
writeFileSync(target, lines.join('\n'));
console.log(`Wrote ${target}`);
