const hand = (kind, prefix = '') => Array.from({ length: 6 }, (_, i) => [`${kind}${i + 1}`, `${prefix}Digit${i + 1}`]);
export const KEY_GROUPS = {
  'Play hand card': hand('play'),
  'Churn hand card': hand('churn', 'Shift+'),
  'Store hand card': hand('store', 'Alt+'),
  'Play Reserve card': ['Digit7', 'Digit8', 'Digit9', 'Digit0'].map((key, i) => [`reserve${i + 1}`, key]),
  'Choose hero / Relay': [['heroV', 'KeyQ'], ['heroC', 'KeyW'], ['heroS', 'KeyE']],
  'Combat shortcuts': [['target', 'KeyT'], ['targetPrevious', 'Shift+KeyT'], ['enemyInfo', 'KeyI'], ['cardInfo', 'KeyX'],
    ['finish', 'Space'], ['flow', 'KeyF'], ['guard', 'KeyG'], ['takeBack', 'Backspace'], ['pause', 'KeyP']],
};
export const DEFAULT_BINDINGS = Object.freeze(Object.fromEntries(Object.values(KEY_GROUPS).flat()));
const allowedKey = /^(?:Alt\+)?(?:Shift\+)?(?:Key[A-Z]|Digit[0-9]|Numpad[0-9]|Space|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Arrow(?:Up|Down|Left|Right)|Bracket(?:Left|Right)|Comma|Period|Slash|Semicolon|Quote|Minus|Equal|Backquote|Backslash)$/;

export function chordOf(event) {
  if (event.ctrlKey || event.metaKey || event.isComposing || event.getModifierState?.('AltGraph')) return null;
  const chord = `${event.altKey ? 'Alt+' : ''}${event.shiftKey ? 'Shift+' : ''}${event.code || ''}`;
  return allowedKey.test(chord) ? chord : null;
}

export function bindingsWith(input) {
  const defaults = { ...DEFAULT_BINDINGS };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return defaults;
  const bindings = { ...defaults };
  for (const action of Object.keys(defaults)) {
    if (typeof input[action] === 'string' && allowedKey.test(input[action])) bindings[action] = input[action];
  }
  return new Set(Object.values(bindings)).size === Object.keys(bindings).length ? bindings : defaults;
}

export function rebind(bindings, action, event) {
  const chord = chordOf(event);
  if (!chord || !Object.hasOwn(DEFAULT_BINDINGS, action)) return { error: 'reserved' };
  const conflict = Object.keys(bindings).find((key) => key !== action && bindings[key] === chord);
  if (conflict) return { error: 'conflict', conflict };
  return { bindings: { ...bindings, [action]: chord } };
}

export function keyAction(bindings, event) {
  const chord = chordOf(event);
  if (!chord || event.defaultPrevented || event.repeat) return null;
  return Object.keys(bindings).find((x) => bindings[x] === chord) || null;
}

export function bindingLabel(chord, map) {
  if (!chord) return '';
  const pieces = chord.split('+');
  const code = pieces.pop();
  const fallback = code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
  const arrow = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[code];
  const shown = /^[a-z0-9 ]$/i.test(map?.get(code) || '') || /^\p{L}$/u.test(map?.get(code) || '') ? map.get(code).toUpperCase().trim() : '';
  return [...pieces, arrow || shown || fallback].join('+');
}
