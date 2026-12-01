import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { studioSvg } from '../src/data/studio.js';

const output = process.argv[2] || 'storefront/art/branding';
await mkdir(output, { recursive: true });
for (const variant of ['icon', 'horizontal', 'vertical', 'full']) {
  const file = path.join(output, `otherturn-${variant}.svg`);
  await writeFile(file, studioSvg(variant) + '\n');
}
