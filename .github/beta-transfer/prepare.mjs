import assert from 'node:assert/strict';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const [archive, site, staging, version, kind, checksum] = process.argv.slice(2);
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.ok(kind === 'Windows' || kind === 'Swift Playgrounds');
assert.match(checksum, /^[a-f0-9]{64}$/);
const name = path.basename(archive);
assert.match(name, /^[A-Za-z0-9.-]+\.zip$/);
const zip = await fs.readFile(archive);
assert.equal(createHash('sha256').update(zip).digest('hex'), checksum);
const key = randomBytes(32);
const prefix = `private-beta/${randomBytes(12).toString('hex')}/`;
const base = new URL(prefix, site);
const folder = path.join(staging, 'web');
await fs.mkdir(folder, { recursive: true });

const files = [];
const chunkSize = 8 * 1024 * 1024;
for (let offset = 0; offset < zip.length; offset += chunkSize) {
  const filename = `part-${String(files.length).padStart(2,'0')}.bin`;
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(Buffer.from(filename));
  const encrypted = Buffer.concat([cipher.update(zip.subarray(offset,offset+chunkSize)), cipher.final(), cipher.getAuthTag()]);
  await fs.writeFile(path.join(folder,filename),Buffer.concat([nonce, encrypted]));
  files.push(filename);
}
const config = JSON.stringify({name, checksum, bytes:zip.length, files});
await fs.writeFile(path.join(folder, 'download.html'), `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>SIGNAL//BREAK private beta download</title>
<style>
body{font:17px system-ui,sans-serif;max-width:42rem;margin:3rem auto;padding:1rem;color:#f4e9d4;background:#211922}
button,a{font:inherit;color:#241626;background:#ffdf99;padding:.65rem .9rem;border:0;border-radius:.3rem}
button:disabled{opacity:.5} progress{width:100%} [hidden]{display:none}
</style>
<main>
<h1>SIGNAL//BREAK ${version}</h1>
<p>${kind} beta · ${(zip.length / 1048576).toFixed(1)} MiB</p>
<button id="prepare">Prepare download</button>
<progress id="progress" value="0" hidden></progress>
<p id="status" role="status"></p>
<p><a id="save" hidden>Save the beta ZIP</a></p>
</main>
<script>
const config = ${config};
const button = document.querySelector('#prepare');
const status = document.querySelector('#status');
const progress = document.querySelector('#progress');
const save = document.querySelector('#save');
const secret = location.hash.slice(1);
button.disabled = !/^[A-Za-z0-9_-]{43}$/.test(secret) || !globalThis.crypto?.subtle;
if (button.disabled) status.textContent = 'Open the full private HTTPS download link to prepare the ZIP.';
button.addEventListener('click', async () => {
  button.disabled = true;
  progress.hidden = false;
  progress.max = config.files.length;
  progress.value = 0;
  try {
    const raw = Uint8Array.from(atob(secret.replaceAll('-','+').replaceAll('_','/')+'='), ch => ch.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const result = new Uint8Array(config.bytes);
    const encoder = new TextEncoder();
    let offset = 0;
    for (const file of config.files) {
      status.textContent = 'Downloading ' + (progress.value+1) + ' of ' + config.files.length;
      const response = await fetch(file, {cache:'no-store'});
      if (!response.ok) throw Error('The mirror returned HTTP ' + response.status);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.subarray(0,12), additionalData:encoder.encode(file)}, key, bytes.subarray(12));
      result.set(new Uint8Array(plain),offset);
      offset += plain.byteLength;
      progress.value += 1;
    }
    status.textContent = 'Verifying the ZIP…';
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', result)), x => x.toString(16).padStart(2,'0')).join('');
    if (offset !== config.bytes || digest !== config.checksum) throw Error('The ZIP failed its integrity check.');
    save.href = URL.createObjectURL(new Blob([result], {type:'application/zip'}));
    save.download = config.name;
    save.hidden = false;
    status.textContent = 'ZIP verified. Choose Save below.';
  } catch (error) {
    status.textContent = 'Download could not be prepared. ' + (error.message || 'Check the connection and try again.');
    button.disabled = false;
  }
});
</script>
</html>`);
const url = new URL('download.html',base);
url.hash = key.toString('base64url');
await fs.writeFile(path.join(staging,'receipt.json'), JSON.stringify({url:url.href,name,checksum,bytes:zip.length,prefix,kind}), {mode:0o600});
