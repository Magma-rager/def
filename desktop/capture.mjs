// Linux Electron media capture. Combat commands are issued through visible controls.
// The EX and boss clips use the disclosed pre-encounter fixtures in capture.json.
import { enterMenu } from '../tools/lib/enter-menu.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { _electron } from 'playwright';
import { installUiPolicy, uiDecision, uiPerform } from '../tools/lib/uibot.mjs';

const [binary, folder = 'desktop/out/media'] = process.argv.slice(2);
if (!process.env.DISPLAY || !binary) throw Error('Supply a Linux Electron binary and a 1920x1080 X11 display.');
const out = path.resolve(folder);
await fs.mkdir(out, { recursive: true });
const userData = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-media-'));
await fs.writeFile(path.join(userData, 'display.json'), JSON.stringify({ mode: 'borderless', resolution: 'auto', scale: 1 }));
const app = await _electron.launch({executablePath: path.resolve(binary), args: [`--user-data-dir=${userData}`]});
const p = await app.firstWindow();
const title = name => p.getByRole('button', { name, exact: true }).last();
const pause = (ms = 1000) => p.waitForTimeout(ms);
const shot = (name) => p.screenshot({path: path.join(out,`${name}.jpg`), quality: 95});
const clips = [];
let video;
let recording;
const errors = [];
p.on('pageerror', e => errors.push(e.message));
try {
  await enterMenu(p);
  await p.evaluate(() => document.fonts.ready);
  assert.deepEqual(await p.evaluate(() => [innerWidth,innerHeight]), [1920,1080]);
  await installUiPolicy(p);
  await p.reload();
  await enterMenu(p);
  await title('Settings').click();
  await p.locator('#set-hints').uncheck();
  await title('Done').click();
  const now = Date.now();
  video = spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','x11grab','-framerate','30','-video_size','1920x1080',
    '-draw_mouse','0','-i',process.env.DISPLAY,'-pix_fmt','yuv420p','-c:v','libx264','-preset','ultrafast','-threads','3',
    '-crf','19',path.join(out,'gameplay-source.mp4')],{stdio:['pipe','ignore','inherit']});
  recording = once(video,'exit');
  await p.evaluate(async () => {
    const a = window.__sb.audio;
    if (!a.ctx) throw Error('Audio was not activated by the settings interaction');
    const stream = a.ctx.createMediaStreamDestination();
    a.headroom.connect(stream);
    const recorder = new MediaRecorder(stream.stream, { mimeType:'audio/webm;codecs=opus' });
    const chunks = [];
    recorder.ondataavailable = ({data}) => chunks.push(data);
    window.__storefrontMix = { recorder, chunks };
    recorder.start();
  });
  const mark = (caption) => clips.push({ caption, seconds:(Date.now()-now)/1000 });
  await shot('01-title'); await pause(900);
  await title('New Run').click(); await shot('02-starting-relics'); await title('Begin').click();
  for(let i=0;i<20 && await p.locator('.dlg-skip').count();i++) { await p.locator('.dlg-skip').last().click(); await pause(110); }
  await p.locator('.map-node.avail').first().waitFor();
  mark('Chart your route across three Acts');
  await shot('03-campaign-map'); await pause(3100);
  const battleId = await p.evaluate(() => {
    const r = window.__sb.run;
    return r.availableNodes().find(id => r.node(id).type === 'battle') || r.availableNodes()[0];
  });
  await p.locator(`.map-node[data-node="${battleId}"]`).click(); await title('Travel').click();
  await p.locator('.hand .card:not(.leaving)').first().waitFor();
  mark('Build combos in real time');
  await shot('04-ordinary-combat');
  const battle = async () => {
    for(let i=0;i<220 && await p.evaluate(() => !!window.__sb.battle);i++) {
      if (await p.locator('.dlg-skip').count()) await p.locator('.dlg-skip').last().click();
      else if (await title('Got it').count()) await title('Got it').click();
      else if (await p.locator('.modal').count() && await title('Continue').count()) await title('Continue').click();
      else await uiPerform(p, await uiDecision(p,'quick'));
      await pause(250);
    }
  };
  await battle();
  for (let i=0; i<35 && !(await p.locator('.reward-cards .card').count()); i++) {
    if (await p.locator('.dlg-skip').count()) await p.locator('.dlg-skip').last().click();
    await pause(200);
  }
  await p.locator('.reward-cards .card').first().waitFor();
  mark('Draft attacks, Artes and tactical support');
  await shot('05-card-rewards'); await p.locator('.reward-cards .card').first().click(); await pause(1100);
  await title('Take card').click(); await pause(1500); await title('Continue').click();
  await p.locator('.map-node.avail').first().waitFor();
  await p.evaluate(() => {
    const a=window.__sb, r=a.run;
    const ids=['scrapline','hotwire','piston_strike','scrapfall','scrapline_b','thermal_lance'];
    const deck=ids.map((id,i)=>({uid:`media${i}`,id,up:false}));
    r.d.deck=[...deck,...r.d.deck];
    const node=r.d.map.nodes.find(n=>n.type==='boss');
    r.d.pending={type:'battle', nodeId:node.id, enemies:['scrap_tyrant'], boss:true, bossId:'scrap_tyrant'};
    a.route();
    const c=a.battle.combat;
    c.hand=deck.map(x=>x.uid);
    c.draw=c.draw.filter(id=>!c.hand.includes(id));
    c.momentum=5;
    a.battle.updateHud(true);
  });
  while(await p.locator('.dlg-skip').count()) { await p.locator('.dlg-skip').last().click(); await pause(100); }
  mark('Link ascending attacks into a hero’s Arte');
  await shot('06-scrap-tyrant');
  const play = async (i) => {
    await p.locator(`.hand .card[data-uid="media${i}"]`).click({ force:true });
    await pause(490);
  };
  await p.locator('.hero-btn[data-hero="V"]').click();
  for(const i of [0,1,2,3]) await play(i);
  await p.waitForFunction(() => Object.hasOwn(window.__sb.run.d.progress.recipes,'straight_circuit'), null, { timeout:7000 });
  mark('Straight Circuit • EX Combo');
  await shot('07-ex-straight-circuit');
  await p.locator('.hero-btn[data-hero="C"]').click();
  await play(4); await play(5);
  mark('Relay to a second hero before the chain fades');
  await shot('08-relay');
  await pause(2200);
  await p.evaluate(() => window.__sb.openMuseum());
  mark('Discover more strategies in the Museum');
  await p.locator('.museum [data-tab="Journal"]').click();
  await shot('09-ex-journal');
  await pause(2600);
  clips.push({seconds:(Date.now()-now)/1000});
  const audio = await p.evaluate(async () => {
    const { recorder, chunks } = window.__storefrontMix;
    await new Promise(resolve => { recorder.onstop = resolve; recorder.stop(); });
    const data = new Uint8Array(await new Blob(chunks).arrayBuffer());
    return Array.from(data);
  });
  await fs.writeFile(path.join(out,'gameplay-mix.webm'), Buffer.from(audio));
} finally {
  if (video) { video.stdin.write('q'); await recording; }
  await fs.writeFile(path.join(out,'capture.json'),JSON.stringify({clips,errors,
    environment:'Native Linux Electron with X11; shared renderer with Windows',
    fixtures:'Framing uses 1920x1080. Title, map, first fight and first reward use ordinary progression. Scrap Tyrant scene loads a late-fight deck and five Momentum so the six selected real card actions demonstrate Straight Circuit and Relay. EX Journal opens from the genuine recorded discovery.'},null,2));
  await app.evaluate(({app}) => app.exit(0)).catch(()=>{});
  await fs.rm(userData,{recursive:true,force:true,maxRetries:3}).catch(()=>{});
}
assert.deepEqual(errors,[]);
