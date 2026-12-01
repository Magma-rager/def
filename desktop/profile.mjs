import { enterMenu } from '../tools/lib/enter-menu.mjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { _electron } from 'playwright';
const [exe, out, longSeconds = '45'] = process.argv.slice(2);
if (!exe || !out) throw Error('Usage: node desktop/profile.mjs EXECUTABLE REPORT.json [battle seconds]');
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-perf-'));
const begin = performance.now();
const electron = await _electron.launch({ executablePath:path.resolve(exe),args:[`--user-data-dir=${profile}`] });
const page = await electron.firstWindow();
const errors=[];
page.on('pageerror', e=>errors.push(e.message));
const result = { platform: process.platform, host: { arch: os.arch(), cpu: os.cpus()[0]?.model, logicalCores: os.cpus().length, ramGiB: +(os.totalmem()/2**30).toFixed(1) }, errors, samples: [] };
try {
  await enterMenu(page);
  result.startupMs = Math.round(performance.now()-begin);
  result.electron = await electron.evaluate(() => process.versions.electron);
  const sample = async (name, seconds) => {
    await page.evaluate(() => {
      window.__profile = { frames: [], previous: null, draws: 0, work: [] };
      const data=window.__profile;
      const proto=CanvasRenderingContext2D.prototype;
      if (!window.__profileHook) {
        window.__profileHook=true;
        const transform=proto.setTransform;
        proto.setTransform=function(...args) {
          if (this.canvas.matches('.scene-canvas,.battle-canvas') && window.__profile) window.__profile.draws++;
          return transform.apply(this, args);
        };
      }
      const tick=(time)=>{
        if(window.__profile!==data) return;
        if(data.previous!==null) data.frames.push(time-data.previous);
        data.previous=time;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await electron.evaluate(({ app })=>app.getAppMetrics());
    await page.waitForTimeout(seconds*1000);
    const native=await electron.evaluate(({ app })=>app.getAppMetrics().map(({ type, memory, cpu })=>({ type,windowsSet:memory.workingSetSize,cpuPct:cpu.percentCPUUsage })));
    const info=await page.evaluate(()=>{
      const {frames,draws}=window.__profile;
      window.__profile=null;
      frames.sort((a,b)=>a-b);
      return { frames:frames.length,draws,frameMedianMs:frames[Math.floor(frames.length*.5)],frameP95Ms:frames[Math.floor(frames.length*.95)],heapBytes:performance.memory?.usedJSHeapSize,viewport:[innerWidth,innerHeight,devicePixelRatio],combatSeconds:window.__sb.battle?.combat.t };
    });
    result.samples.push({ name,seconds,...info,native });
  };
  await sample('title',3);
  await page.evaluate(()=>{const app=window.__sb;app.settings.reducedMotion=true;app.syncMotion();});
  await sample('reduced-motion title',3);
  await page.evaluate(()=>{ const a=window.__sb;a.settings.hints=false;a.settings.reducedMotion=false;a.syncMotion();a.startFixtureRun('beta_badge',3519577); });
  await page.locator('.dlg-skip').first().click();
  await page.locator('.map-node.avail').first().click();
  await page.getByRole('button',{name:'Travel',exact:true}).click();
  await page.locator('.battle-canvas').waitFor();
  // Performance fixture leaves enemies inert so a long render sample stays on the battlefield.
  await page.evaluate(()=>{const c=window.__sb.battle.combat; for(const e of c.enemies) {e.atb=-10000;e.hp=10000;}});
  await sample('battle steady',Number(longSeconds));
  await page.evaluate(()=>window.__sb.pause());
  await sample('paused battlefield',4);
  const closed=electron.waitForEvent('close');
  const closeStart=performance.now();
  await electron.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());
  await page.getByRole('button',{name:'Save & quit',exact:true}).click();
  await closed;
  result.confirmedShutdownMs=Math.round(performance.now()-closeStart);
} finally {
  await electron.evaluate(({app})=>app.exit(0)).catch(()=>{});
  await fs.mkdir(path.dirname(path.resolve(out)),{recursive:true});
  await fs.writeFile(out,JSON.stringify(result,null,2)+'\n');
  await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
