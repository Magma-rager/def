// Assembles the iPad/iPhone app project: copies the ios/ template, adds the App Store icon and the
// single-file game page, then zips it as dist/ios/SignalBreak.swiftpm.zip for Swift Playgrounds.
// Run after `npm run build`.
import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';
import yazl from 'yazl';
import path from 'node:path';
import { FONT_NOTICE_FILE, verifyWebFontNotices } from './font-notices.mjs';

const SRC = 'ios/SignalBreak.swiftpm';
const OUT_DIR = 'dist/ios';
const OUT = `${OUT_DIR}/SignalBreak.swiftpm`;
if (!fs.existsSync('dist/app.html')) throw new Error('dist/app.html missing: run `npm run build` first');
verifyWebFontNotices('dist');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.cpSync(SRC, OUT, { recursive: true, filter: (p) => !p.endsWith('README.txt') });
fs.copyFileSync('public/app-icon-1024.png', `${OUT}/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png`);
fs.copyFileSync('dist/app.html', `${OUT}/Resources/game.html`);
fs.copyFileSync(`dist/${FONT_NOTICE_FILE}`, `${OUT}/Resources/${FONT_NOTICE_FILE}`);
const stamp = new Date('2000-01-01T00:00:00Z');
const files = fs.readdirSync(OUT, { recursive: true }).sort().map((file) => path.join('SignalBreak.swiftpm', file));
const zip = new yazl.ZipFile();
const writing = pipeline(zip.outputStream, fs.createWriteStream(`${OUT_DIR}/SignalBreak.swiftpm.zip`));
for (const file of files) {
  const source = path.join(OUT_DIR, file);
  if (fs.statSync(source).isFile()) {
    zip.addFile(source, file.split(path.sep).join('/'), { mtime: stamp, mode: 0o100644 });
  }
}
zip.end();
await writing;
const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
console.log(`${OUT}/ and ${OUT_DIR}/SignalBreak.swiftpm.zip (${kb(`${OUT_DIR}/SignalBreak.swiftpm.zip`)})`);
