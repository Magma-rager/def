// Act themes and boss preparation options (Prepared plans).
// Effects are applied by engine/run.js chooseBossPrep and engine/combat.js; text is the player-facing contract.
export const THEME_NAMES = { 1: 'The Scrapworks', 2: 'The Broken Protocol', 3: 'The Severed Signal' };

export const PREPARED_PLANS = [
  { id: 'brace', name: 'Brace Protocol', text: 'Start with 15 Guard and +1 Churn charge.', prep: { startGuard: 15, churnBonus: 1 } },
  { id: 'scout', name: 'Scout Report', text: 'Delay the boss’s first action by 4 ATB seconds and start with the boss Exposed for 6s.', prep: { bossDelay: 4, bossExposed: 6 } },
  { id: 'tuned', name: 'Tuned Opening', text: 'Heal 15% now and start with 4 Momentum.', prep: { startMomentum: 4 }, healPct: 0.15 },
];

// Labels for completed historical runs.
export const LEGACY_VOLATILE_NAMES = {
  overcharged: 'Overcharged', redline: 'Redline', wildcard: 'Wildcard', scramble: 'Signal Scramble',
};
