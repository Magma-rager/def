// Compare immutable 0.2.21 and current 0.2.22 with ordinary rewards and matched seeds.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ARCHETYPES } from '../src/data/cards.js';
import { simulateCampaign } from './simulate.mjs';

const [baseline, output, first = '1001', sample = '20'] = process.argv.slice(2);
if (!baseline || !output || !Number.isInteger(+sample) || +sample < 1) {
  throw Error('Usage: node tools/phase22-rhythm.mjs <0.2.21 checkout> <report.json> [first seed] [seeds per cohort]');
}
const { simulateCampaign: archived } = await import(pathToFileURL(path.resolve(baseline, 'tools/simulate.mjs')));
const { Combat: ArchivedCombat } = await import(pathToFileURL(path.resolve(baseline, 'src/engine/combat.js')));
const baselineWall = new WeakMap();
const archivedUpdate = ArchivedCombat.prototype.update;
ArchivedCombat.prototype.update = function measureUpdate(dt) {
  baselineWall.set(this, (baselineWall.get(this) || 0) + dt);
  return archivedUpdate.call(this, dt);
};
const archivedGain = ArchivedCombat.prototype.gainChurn;
ArchivedCombat.prototype.gainChurn = function markEffectGain(n) {
  const before = this.events.length;
  const result = archivedGain.call(this, n);
  for (const event of this.events.slice(before)) if (event.type === 'churnGain') event.source = 'effect';
  return result;
};
const cohorts = [['quick', .55], ['regular', 1], ['learner', 2.5], ['learner', 1.4]]
  .map(([profile, reaction]) => ({ name: reaction === 1.4 ? 'learner-1.4s' : profile, profile, reaction }));
for (const target of Object.keys(ARCHETYPES)) cohorts.push({ profile: 'regular', reaction: 1, target, tactics: 'auto' });
const rows = [];
for (const [label, simulate, presentation] of [['0.2.21', archived, false], ['0.2.22', simulateCampaign, true]]) {
  for (const { name, profile, reaction, target = null, tactics = null } of cohorts) {
    if (process.env.SB_COHORT && !process.env.SB_COHORT.split(',').includes(target || name)) continue;
    const data = [];
    for (let seed = +first; seed < +first + +sample; seed++) {
      const battles = [];
      const campaign = simulate(seed, { profile, reaction, target, tactics, presentation, audit: true,
        observeBattle(setup, outcome, c) {
          const stats = outcome.stats;
          const events = c.events;
          const stages = c.presentation || {};
          battles.push({ act: setup.act, kind: setup.kind, enemies: setup.enemies, victory: outcome.victory,
            game: c.t, wall: stages.elapsed ?? baselineWall.get(c), opening: stages.opening || 0, aftermath: stages.aftermath || 0,
            windup: stages.windup || 0, followThrough: stages.followThrough || 0,
            combos: stats.combos, chainCards: stats.chainCards, perfect: stats.perfect, cashout: stats.cashouts,
            manual: events.filter((e) => e.type === 'commit' && e.cmdType === 'finish').length,
            expiry: stats.flowExpirations ?? stats.forced,
            enemyActs: events.filter((e) => e.type === 'enemyAct').length,
            damageTaken: stats.damageTaken, guardAbsorbed: stats.guardAbsorbed,
            relays: stats.relays, relayMomentum: stats.relayMomentum,
            momentum: stats.momentumGained, spent: stats.momentumSpent, churn: stats.churns,
            regenerated: events.filter((e) => e.type === 'churnGain' && (e.source === 'regen' || (!presentation && !e.source)))
              .reduce((n, e) => n + e.n, 0),
            reserve: stats.reservePlays, flow: stats.flowGained, ex: stats.exActivations });
        } });
      data.push({ seed, result: campaign.result, act: campaign.act, arch: campaign.arch, opening: campaign.opening, battles });
    }
    const battles = data.flatMap((run) => run.battles);
    const sums = {};
    for (const battle of battles) for (const [key, value] of Object.entries(battle)) {
      if (typeof value === 'number' && key !== 'act') sums[key] = (sums[key] || 0) + value;
    }
    const wins = data.filter((run) => run.result === 'victory').length;
    const row = { version: label, cohort: target || name, seedCount: data.length, wins, battles: battles.length,
      openingWins: data.filter((run) => run.opening.victory).length,
      bossesWon: battles.filter((b) => b.kind === 'boss' && b.victory).length,
      formation: target ? data.filter((run) => run.arch === target).length : null,
      perBattle: Object.fromEntries(Object.entries(sums).map(([key, n]) => [key, +(n / battles.length).toFixed(3)])), data };
    console.log(label, row.cohort, `${wins}/${sample}`, JSON.stringify(row.perBattle));
    rows.push(row);
  }
}
fs.writeFileSync(output, JSON.stringify(rows, null, 2));
