import fs from 'node:fs/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';
import yazl from 'yazl';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { VERSION } from '../src/version.js';
import { FONT_NOTICE_FILE, verifyWebFontNotices } from '../tools/font-notices.mjs';

const base = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(base);
const out = path.resolve(base, 'out');
const [platform = process.platform, arch = 'x64'] = process.argv.slice(2);
if (!['win32', 'linux'].includes(platform) || arch !== 'x64') {
  throw new Error('Supported package targets are win32 x64 and linux x64.');
}
const desktop = JSON.parse(await fs.readFile(path.join(base, 'package.json'), 'utf8'));
if (desktop.version !== VERSION) throw new Error('Desktop package version must match the game.');
const electronChecksums = JSON.parse(await fs.readFile(path.join(base, 'node_modules/electron/checksums.json'), 'utf8'));
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'signalbreak-build-'));
try {
  const dist = path.join(temp, 'web');
  const stage = path.join(temp, 'app');
  execFileSync(process.execPath, ['tools/build.mjs'], {
    cwd: root, stdio: 'inherit', env: { ...process.env, SB_BUILD_DIR: dist },
  });
  verifyWebFontNotices(dist);
  await fs.mkdir(stage);
  await fs.copyFile(path.join(dist, 'app.html'), path.join(stage, 'game.html'));
  await fs.copyFile(path.join(root, 'public', 'icon-512.png'), path.join(stage, 'icon.png'));
  for (const file of ['main.cjs', 'preload.cjs', 'display.cjs', 'steam.cjs']) await fs.copyFile(path.join(base, file), path.join(stage, file));
  await fs.writeFile(path.join(stage, 'steam-achievements.json'), JSON.stringify(ACHIEVEMENTS.map((a) => a.id)));
  await fs.writeFile(path.join(stage, 'package.json'), JSON.stringify({
    name: 'signalbreak', productName: 'SignalBreak', version: VERSION, main: 'main.cjs',
  }));
  const [installed] = await packager({
    dir: stage, out, platform, arch, overwrite: true, asar: true,
    name: 'SignalBreak', executableName: 'SignalBreak', electronVersion: desktop.devDependencies.electron,
    download: { checksums: electronChecksums },
    appVersion: VERSION, buildVersion: VERSION,
    ...(platform === 'win32' ? { icon: path.join(base, 'icon.ico'), win32metadata: {
      CompanyName: 'Magma-rager', FileDescription: 'SIGNAL//BREAK', ProductName: 'SIGNAL//BREAK',
    } } : {}),
  });
  await fs.copyFile(path.join(dist, FONT_NOTICE_FILE), path.join(installed, FONT_NOTICE_FILE));
  if (platform === 'win32') {
    await fs.copyFile(path.join(base, 'portable-readme.txt'), path.join(installed, 'README.txt'));
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    await fs.writeFile(path.join(installed, 'BUILD.txt'), `SIGNAL//BREAK ${VERSION}\nSource ${commit}\nElectron ${desktop.devDependencies.electron}\nWindows x64\n`);
    const archive = path.join(out, `SignalBreak-${VERSION}-Windows-x64.zip`);
    const zip = new yazl.ZipFile();
    const writing = pipeline(zip.outputStream, createWriteStream(archive));
    await addFiles(zip, installed);
    zip.end();
    await writing;
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive)) hash.update(chunk);
    await fs.writeFile(archive + '.sha256', `${hash.digest('hex')}  ${path.basename(archive)}\n`);
    console.log(archive);
  }
  console.log(installed);
} finally {
  await fs.rm(temp, { recursive: true, force: true });
}

async function addFiles(zip, directory, prefix = 'SignalBreak') {
  const entries = (await fs.readdir(directory, { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  for (const entry of entries) {
    const file = path.join(directory, entry.name);
    const key = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) await addFiles(zip, file, key);
    else zip.addFile(file, key, { mtime: new Date('1980-01-01T00:00:00Z'), mode: 0o100644 });
  }
}
