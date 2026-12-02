// Wall-clock staging. Combat's original action, impact and Recovery clocks stay separate.
export const AFTERMATH = 2.4;
export const LONG_FUSE = 1.5;

export function actionStaging(type, card, impact, duration) {
  if (type === 'finish') return { impact, duration };
  if (type === 'relay') return { impact: 0.34, duration: 1.0 };
  if (type === 'support') return { impact: Math.max(0.31, impact), duration: 0.94 };
  if (card.category === 'basic') {
    const rank = Math.min(3, Math.max(1, card.rank));
    return { impact: Math.max(impact, [0.29, 0.35, 0.42][rank - 1]), duration: [0.88, 1.02, 1.14][rank - 1] };
  }
  const rank = Math.min(6, Math.max(4, card.rank));
  return { impact: [0.46, 0.62, 0.81][rank - 4], duration: [1.8, 2.4, 3.2][rank - 4] };
}
