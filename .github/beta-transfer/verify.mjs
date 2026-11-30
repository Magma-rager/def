import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const [modulePath,staging] = process.argv.slice(2);
const receipt = JSON.parse(await fs.readFile(path.join(staging,'receipt.json'),'utf8'));
const line = `[Open the private Windows beta download](${receipt.url})`;
const href = /^\[Open the private Windows beta download\]\((https?:\/\/[^\s()]+)\)$/.exec(line)?.[1];
assert.equal(href,receipt.url);
const {chromium} = await import(modulePath);
const browser = await chromium.launch({ channel:'chrome', args:['--no-sandbox'] });
const key = new URL(href).hash.slice(1);
try {
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage();
  await page.goto(href.split('#')[0],{waitUntil:'domcontentloaded'});
  if (!(await page.getByRole('button',{name:'Prepare Windows download'}).isDisabled())) throw Error('Missing private key should block decryption.');
  await page.goto(href,{waitUntil:'domcontentloaded'});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Prepare Windows download'}).click();
  const save=page.getByRole('link',{name:'Save the Windows beta ZIP'});
  await save.waitFor({timeout:150000});
  const [download] = await Promise.all([page.waitForEvent('download'),save.click()]);
  assert.equal(download.suggestedFilename(),receipt.name);
  const bytes = await fs.readFile(await download.path());
  assert.equal(bytes.length,receipt.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),receipt.checksum);
  await fs.writeFile(path.join(staging,'download.md'),line,{mode:0o600});
  console.log(`Chromium saved and SHA-256 verified all ${bytes.length} bytes.`);
} catch(error) {
  console.error(String(error.message).replaceAll(key,'[private key]'));
  process.exitCode=1;
} finally {
  await browser.close();
}
