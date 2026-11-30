import fs from 'node:fs/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yazl from 'yazl';
import { VERSION } from '../src/version.js';
import { FONT_NOTICE_FILE, verifyWebFontNotices } from '../tools/font-notices.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = path.join(root,'dist');
const emitted = path.join(root,'desktop/out');
const out = path.join(emitted,'candidate');
const edition = `SignalBreak-${VERSION}`;
const source = execFileSync('git', ['rev-parse','HEAD'], { cwd:root,encoding:'utf8' }).trim();
verifyWebFontNotices(dist);
const native = path.join(emitted,'SignalBreak-win32-x64');
const built = await fs.readFile(path.join(native,'BUILD.txt'),'utf8');
const game = await fs.readFile(path.join(dist,'index.html'),'utf8');
const license = await fs.readFile(path.join(dist,FONT_NOTICE_FILE));
if (!built.includes(`Source ${source}\n`) || !game.includes(`commit:"${source.slice(0,7)}"`) ||
    !license.equals(await fs.readFile(path.join(dist,'ios/SignalBreak.swiftpm/Resources',FONT_NOTICE_FILE)))) {
  throw Error('Align Windows, web and Swift Playgrounds builds with HEAD before indexing the candidate.');
}
await fs.mkdir(out,{recursive:true});
const packages = [
  [path.join(emitted, `${edition}-Windows-x64.zip`), `${edition}-Windows-x64.zip`],
  [path.join(emitted, 'storefront', `${edition}-itch-windows.zip`), `${edition}-itch-windows.zip`],
  [path.join(emitted, 'storefront', `${edition}-itch-html5.zip`), `${edition}-itch-html5.zip`],
  [path.join(dist, 'ios/SignalBreak.swiftpm.zip'), `${edition}-Swift-Playgrounds.zip`],
];
for (const [src,name] of packages) await fs.copyFile(src,path.join(out,name));
const web = `${edition}-Web-PWA.zip`;
const zip = new yazl.ZipFile();
const write = pipeline(zip.outputStream,createWriteStream(path.join(out,web)));
for (const file of ['index.html','artifact.html','manifest.webmanifest','sw.js','icon.svg','icon-180.png','icon-192.png','icon-512.png',FONT_NOTICE_FILE]) {
  zip.addFile(path.join(dist,file),file,{mtime:new Date('1980-01-01T00:00:00Z')});
}
zip.end();
await write;
const names = [...packages.map(([,name]) => name),web];
const checks = [];
for (const name of names) {
  const sha = createHash('sha256');
  for await (const data of createReadStream(path.join(out,name))) sha.update(data);
  checks.push(`${sha.digest('hex')}  ${name}`);
}
await fs.writeFile(path.join(out,'SHA256SUMS'),checks.join('\n')+'\n');
const {devDependencies:{electron}} = JSON.parse(await fs.readFile(path.join(root,'desktop/package.json'),'utf8'));
await fs.writeFile(path.join(out,'BUILD.json'),JSON.stringify({version:VERSION,source,electron,channel:'unpublished candidate',packages:names},null,2)+'\n');
console.log(out);
