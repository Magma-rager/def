// Names retained for reading historical run summaries.
export const ADAPTATIONS = {
  ladder: { id: 'long_chain', name: 'Chain Dampener' },
  cashout: { id: 'payout_audit', name: 'Payout Audit' },
  guard: { id: 'guard_pierce', name: 'Guard Piercer' },
  churn: { id: 'churn_tax', name: 'Churn Tax' },
  variantA: { id: 'suit_filter_A', name: 'Suit Filter: A' },
  variantB: { id: 'suit_filter_B', name: 'Suit Filter: B' },
  relay: { id: 'relay_jam', name: 'Relay Jammer' },
  momentum: { id: 'momentum_drain', name: 'Momentum Siphon' },
  flow: { id: 'flow_clamp', name: 'Flow Clamp' },
  reserve: { id: 'reserve_seal', name: 'Reserve Seal' },
  interference: { id: 'lock_harden', name: 'Hardened Locks' },
};

export const ARCH_FROM_ADAPT = Object.fromEntries(Object.entries(ADAPTATIONS).map(([k, v]) => [v.id, k]));

