import fs from 'node:fs/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yazl from 'yazl';
import { VERSION } from '../src/version.js';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { FONT_NOTICE_FILE, verifyWebFontNotices } from '../tools/font-notices.mjs';
import steam from './steam.cjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = path.resolve(process.env.SB_STOREFRONT_OUT || path.join(root, 'desktop/out/storefront'));
const dist = path.join(root, 'dist');
const win = path.join(root, 'desktop/out/SignalBreak-win32-x64');
const steamId = (env) => {
  const id = process.env[env];
  if (!/^\d{1,10}$/.test(id || '') || Number(id) <= 0 || Number(id) > 0xffffffff) throw Error(`Set ${env} to the assigned Steam identifier.`);
  return String(Number(id));
};
const notice = await fs.readFile(path.join(dist, FONT_NOTICE_FILE));
verifyWebFontNotices(dist);
await fs.mkdir(out, { recursive: true });
const built = await fs.readFile(path.join(win, 'BUILD.txt'), 'utf8');
if (!built.startsWith(`SIGNAL//BREAK ${VERSION}\n`) || !notice.equals(await fs.readFile(path.join(win, FONT_NOTICE_FILE)))) {
  throw Error('Build fresh Windows and web packages from the same source.');
}
for (const file of ['SignalBreak.exe','LICENSE','LICENSES.chromium.html','resources/app.asar']) {
  await fs.access(path.join(win, file));
}
const assets = ['index.html','manifest.webmanifest','sw.js','icon.svg','icon-180.png','icon-192.png','icon-512.png',FONT_NOTICE_FILE];
const webZip = new yazl.ZipFile();
const html5 = path.join(out, `SignalBreak-${VERSION}-itch-html5.zip`);
const writing = pipeline(webZip.outputStream, createWriteStream(html5));
for (const file of assets) webZip.addFile(path.join(dist, file), file, { mtime: new Date('1980-01-01T00:00:00Z') });
webZip.end();
await writing;
const portable = `SignalBreak-${VERSION}-Windows-x64.zip`;
const itchWin = path.join(out, `SignalBreak-${VERSION}-itch-windows.zip`);
await fs.copyFile(path.join(root, 'desktop/out', portable), itchWin);
const steamRoot = path.join(out, 'steam');
const content = path.join(steamRoot, 'content/windows');
await fs.rm(steamRoot, { recursive: true, force: true });
await fs.mkdir(path.join(steamRoot, 'scripts'), { recursive: true });
await fs.mkdir(path.join(steamRoot, 'logs'), { recursive: true });
await fs.cp(win, content, { recursive: true });
await fs.writeFile(path.join(steamRoot, 'achievements.json'), JSON.stringify(ACHIEVEMENTS.map(({id,name,description}) =>
  ({ key:steam.apiName(id), name, description })), null, 2) + '\n');
await fs.copyFile(path.join(root,'storefront','STEAM.md'), path.join(steamRoot,'SETUP.md'));
const args = new Set(process.argv.slice(2));
if (args.has('--steam') || args.has('--upload')) {
  const app = steamId('SB_STEAM_APP');
  const depot = steamId('SB_STEAM_DEPOT');
  if (process.env.SB_STEAM_SDK_DIR) {
    const sdk = path.resolve(process.env.SB_STEAM_SDK_DIR);
    const npmPackage = JSON.parse(await fs.readFile(path.join(sdk, 'package.json'), 'utf8'));
    if (npmPackage.name !== 'steamworks.js' || npmPackage.version !== '0.4.0') throw Error('Expected steamworks.js 0.4.0.');
    const staged = path.join(content, 'resources/steamworks');
    await fs.mkdir(path.join(staged, 'dist/win64'), { recursive: true });
    for (const file of ['index.js','LICENSE','dist/win64/steamworksjs.win32-x64-msvc.node','dist/win64/steam_api64.dll']) {
      await fs.copyFile(path.join(sdk, file), path.join(staged, file));
    }
    await fs.writeFile(path.join(content, 'resources/steam.json'), JSON.stringify({
      appId: Number(app), overlay: process.env.SB_STEAM_OVERLAY === '1',
    }));
  }
  const script = path.join(steamRoot, `scripts/app_${app}.vdf`);
  const preview = args.has('--upload') ? '0' : '1';
  await fs.writeFile(script, `"AppBuild"\n{\n  "AppID" "${app}"\n  "Desc" "SIGNAL//BREAK ${VERSION}"\n  "ContentRoot" "../content"\n  "BuildOutput" "../logs"\n  "Preview" "${preview}"\n  "Depots"\n  {\n    "${depot}" "depot_${depot}.vdf"\n  }\n}\n`);
  await fs.writeFile(path.join(steamRoot, `scripts/depot_${depot}.vdf`), `"DepotBuildConfig"\n{\n  "DepotID" "${depot}"\n  "FileMapping"\n  {\n    "LocalPath" "windows/*"\n    "DepotPath" "."\n    "Recursive" "1"\n  }\n}\n`);
  console.log(`SteamPipe ${preview === '1' ? 'preview' : 'upload'} manifest: ${script}`);
  if (args.has('--upload')) {
    const client = process.env.SB_STEAMCMD;
    const user = process.env.SB_STEAM_BUILDER;
    if (!client || !user || !/^[a-zA-Z0-9_]+$/.test(user)) throw Error('Set SB_STEAMCMD and SB_STEAM_BUILDER for the authenticated build account.');
    const result = spawnSync(client, ['+login', user, '+run_app_build', script, '+quit'], { stdio: 'inherit' });
    if (result.error || result.status !== 0) throw Error('SteamCMD failed; inspect its build output.');
  }
}
const checksums = [];
for (const archive of [itchWin, html5]) {
  const hash = createHash('sha256');
  for await (const data of createReadStream(archive)) hash.update(data);
  checksums.push(`${hash.digest('hex')}  ${path.basename(archive)}`);
}
await fs.writeFile(path.join(out, 'SHA256SUMS'), checksums.join('\n') + '\n');
console.log(out);
