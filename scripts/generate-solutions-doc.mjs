import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHALLENGES } from '../apps/api/dist/lab/challenges.js';
import { SOLUTIONS } from './solutions-data.mjs';

const missing = CHALLENGES.filter((challenge) => !SOLUTIONS[challenge.id]).map((challenge) => challenge.id);
const extra = Object.keys(SOLUTIONS).filter((id) => !CHALLENGES.some((challenge) => challenge.id === id));
if (missing.length || extra.length) {
  console.error('Missing solutions:', missing);
  console.error('Unknown solutions:', extra);
  process.exitCode = 1;
}

const categories = [...new Set(CHALLENGES.map((challenge) => challenge.category))];
const lines = [
  '# ZaafHUB solution guide',
  '',
  `Complete reproduction notes for all ${CHALLENGES.length} findings. Base URL: \`http://127.0.0.1:8790\`. Some requests need an \`x-player\` header to keep score; the browser handles that automatically.`,
  '',
  '> Spoilers. This file is the answer key, not the challenge board.',
  '',
  '## Contents',
  '',
  ...categories.map((category) => `- [${category}](#${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')})`),
  '',
];

for (const category of categories) {
  const items = CHALLENGES.filter((challenge) => challenge.category === category);
  lines.push(`## ${category}`, '');
  lines.push('| Finding | Difficulty | How to reproduce |');
  lines.push('| --- | --- | --- |');
  for (const item of items) {
    lines.push(
      `| \`${item.id}\` — ${item.title} | ${item.difficulty} | ${SOLUTIONS[item.id].replace(/\|/g, '\\|')} |`,
    );
  }
  lines.push('');
}
lines.push(
  '## Notes',
  '',
  '- The request-smuggling endpoints model a front-end/back-end disagreement; the `X-Smuggled` marker tells the lab which parser won.',
  '- Upload endpoints use JSON (`name`, `content`) instead of multipart so every finding is easy to reproduce with curl.',
  '- Flags are also accepted through the research desk in the web app or at `POST /api/challenges/:id/flag` with `{ "flag": "ZAF{...}" }`.',
  '',
);
writeFileSync(fileURLToPath(new URL('../docs/SOLUTIONS.md', import.meta.url)), lines.join('\n'));
console.log(`Wrote ${CHALLENGES.length} solutions`);
