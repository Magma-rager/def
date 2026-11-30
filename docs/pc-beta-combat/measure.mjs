import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const [repo, out] = process.argv.slice(2);
const { simulateCampaign } = await import(pathToFileURL(path.resolve(repo, 'tools/simulate.mjs')));
const data = [];
for (const [profile,reaction] of Object.entries({quick:.55,regular:1,learner:1.4})) {
  for (const seed of [...Array.from({length:30},(_,i)=>1001+i),...Array.from({length:30},(_,i)=>2001+i)]) {
    const battles = [];
    const result = simulateCampaign(seed,{profile,reaction,observeBattle(setup,out,c){
      const ended = c.events.filter((e) => e.type === 'comboEnd');
      const acts = c.events.filter((e) => e.type === 'enemyAct');
      const recover = c.events.filter((e) => e.type === 'ready');
      const payout = c.events.filter((e) => e.type === 'cashout' && e.scale === 1);
      const automatic = (kind) => ended.filter((e) => e.kind === kind && e.automatic).length;
      battles.push({ act:setup.act, kind:setup.kind, foes:setup.enemies, won:out.victory, hpLost:setup.hp-out.hp,
        time:c.t, art:c.stats.artes, perfect:c.stats.perfect, cashout:c.stats.cashouts, single:automatic('single'),
        autoCashout:automatic('cashout'), autoPerfect:automatic('perfect'), voluntary:c.events.filter((e)=>e.type==='commit'&&e.cmdType==='finish').length,
        dropped:c.stats.forced, gained:c.stats.momentumGained, spent:c.stats.momentumSpent, strandedChurn:c.stats.strandedChurns,
        recoverStates:c.stats.recoverTime, recoveryAll:c.stats.allRecovering, breathers:recover.length, guard:c.stats.guardAbsorbed,
        acts:acts.length, ex:c.stats.exActivations, payout:payout.reduce((a,e)=>a+e.amount,0) });
    }});
    data.push({profile,seed,win:result.result==='victory',act:result.act,battles});
  }
}
fs.writeFileSync(out,JSON.stringify(data)+'\n');
