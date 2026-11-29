import { CARDS } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import { RELICS } from '../data/relics.js';
import { Run } from './run.js';

const FORMAT = 'signalbreak-save';
const VERSION = 1;
export const MAX_TRANSFER_BYTES = 2 * 1024 * 1024;
const object = (value) => value != null && typeof value === 'object' && !Array.isArray(value);
const types = ['run', 'meta', 'settings'];
const pendingTypes = ['story', 'battle', 'reward', 'shop', 'rest', 'surgery', 'treasure', 'event', 'bossprep', 'mutation', 'gameover'];

export function makeTransfer(data) {
  return JSON.stringify({ format: FORMAT, version: VERSION, data }, null, 2);
}

export function parseTransfer(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_TRANSFER_BYTES) return null;
  try {
    const file = JSON.parse(text, (key, value) => {
      if (key === '__proto__' || key === 'prototype' || key === 'constructor') throw new Error('Reserved key');
      return value;
    });
    if (file?.format !== FORMAT || file.version !== VERSION || !object(file.data)) return null;
    const data = file.data;
    if (!types.every((type) => Object.hasOwn(data, type) && (data[type] === null || object(data[type])))) return null;
    if (data.meta && (!Number.isInteger(data.meta.version) || data.meta.version < 1 || data.meta.version > 3)) return null;
    // Keep the original record; Continue applies the game's existing normalizers and migrations.
    if (data.run && !validRun(Run.load(JSON.parse(JSON.stringify(data.run))))) return null;
    return Object.fromEntries(types.map((type) => [type, data[type]]));
  } catch { return null; }
}

function validRun(run) {
  if (!run) return false;
  const d = run.d;
  if (![1, 2, 3].includes(d.act) || !Number.isInteger(d.seed) || d.seed < 0 || d.seed > 0xffffffff ||
      !Number.isFinite(d.hp) || !Number.isFinite(d.maxHp) || d.hp < 0 || d.hp > d.maxHp || d.maxHp <= 0 ||
      !Array.isArray(d.deck) || !d.deck.length || !d.deck.every((card) => typeof card?.uid === 'string' && Object.hasOwn(CARDS, card.id)) ||
      new Set(d.deck.map(({ uid }) => uid)).size !== d.deck.length ||
      !Array.isArray(d.relics) || !d.relics.every((id) => Object.hasOwn(RELICS, id)) ||
      !Array.isArray(d.party) || ['V', 'C', 'S'].some((id) => !d.party.some((member) => member?.id === id)) ||
      !Array.isArray(d.map?.nodes) || !d.map.nodes.length) return false;
  const p = d.pending;
  if (p == null) return true;
  if (!object(p) || !pendingTypes.includes(p.type)) return false;
  return p.type !== 'battle' || (d.map.nodes.some((node) => node?.id === p.nodeId) &&
    (p.enemies === undefined || (Array.isArray(p.enemies) && p.enemies.length > 0 &&
      p.enemies.every((id) => Object.hasOwn(ENEMIES, id)))));
}
