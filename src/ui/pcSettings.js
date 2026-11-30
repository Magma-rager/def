import { h, clear, btn } from './dom.js';
import { t, ownerName } from '../i18n/index.js';
import { DEFAULT_BINDINGS, KEY_GROUPS, rebind } from './bindings.js';

export const commandNames = {
  target: 'Next target', targetPrevious: 'Previous target', enemyInfo: 'Inspect target', cardInfo: 'Inspect focused card',
  finish: 'Finish / Cash Out', flow: '+FLOW', guard: '+GUARD', takeBack: 'Take back queued command', pause: 'Pause',
};

function actionLabel(action, group) {
  if (action.startsWith('hero')) return ownerName(action.at(-1));
  if (commandNames[action]) return t(commandNames[action]);
  return `${t(group)} ${action.at(-1)}`;
}

export function openControls(app) {
  const output = h('p', { class: 'binding-status', role: 'status' });
  const rows = h('div', { class: 'binding-groups' });
  let active;
  const render = () => {
    clear(rows);
    for (const [title, entries] of Object.entries(KEY_GROUPS)) {
      const group = h('section', { class: 'binding-group' }, h('h3', {}, t(title)));
      rows.append(group);
      for (const [id] of entries) {
        const button = btn(app.keyLabel(id), () => {
          active = button;
          button.textContent = t('Press a key…');
          output.textContent = '';
        }, 'small');
        button.setAttribute('aria-label', `${actionLabel(id, title)} · ${app.keyLabel(id)}`);
        button.dataset.bind = id;
        button.addEventListener('blur', () => { if (active === button) { active = null; button.textContent = app.keyLabel(id); } });
        button.addEventListener('keydown', (event) => {
          if (active !== button || event.key === 'Tab') return;
          event.preventDefault();
          event.stopPropagation();
          if (event.repeat) return;
          if (event.key === 'Escape') { active = null; button.textContent = app.keyLabel(id); return; }
          if (/^(Shift|Control|Alt|Meta)$/.test(event.key)) return;
          const result = rebind(app.keys, id, event);
          if (result.error) {
            const group = Object.keys(KEY_GROUPS).find((label) => KEY_GROUPS[label].some(([key]) => key === result.conflict));
            output.textContent = result.error === 'conflict' ? t('Already bound to {action}.', { action: actionLabel(result.conflict, group) }) : t('Choose a different key.');
            return;
          }
          app.setBindings(result.bindings);
          active = null;
          render();
          rows.querySelector(`[data-bind="${id}"]`)?.focus();
          output.textContent = t('Binding saved.');
        });
        group.append(h('div', { class: 'binding-row' }, h('span', {}, actionLabel(id, title)), button));
      }
    }
  };
  render();
  const close = app.modal(h('div', { class: 'panel wide pc-settings' }, h('h2', {}, t('Keyboard controls')),
    h('p', { class: 'dim' }, t('Select a binding and press its new key. The shortcuts use physical key positions. Escape cancels editing.')),
    output, rows, h('div', { class: 'row-btns end' }, btn(t('Reset shortcuts'), () => {
      app.setBindings({ ...DEFAULT_BINDINGS }); render(); output.textContent = t('Default shortcuts restored.');
    }, ''), btn(t('Done'), () => close(), 'primary'))), { dismiss: true });
}

export async function openDisplay(app) {
  const settings = await app.desktop.getDisplay();
  if (!settings) return;
  const field = (name, value, items, id) => h('label', { class: 'set-row' }, h('span', {}, name),
    h('select', { id }, ...items.map(([key, name]) => h('option', { value: key, selected: String(value) === key }, name))));
  const mode = field(t('Display mode'), settings.mode, [['windowed', t('Windowed')], ['fullscreen', t('Fullscreen')], ['borderless', t('Borderless fullscreen')]], 'pc-mode');
  const resolution = field(t('Window resolution'), settings.resolution, ['auto', '1280x720', '1366x768', '1920x1080', '2560x1440', '2560x1080', '3440x1440'].map((key) => [key, key === 'auto' ? t('Automatic') : key.replace('x', ' × ')]), 'pc-resolution');
  const scale = field(t('Interface scale'), settings.scale, [0.85, 1, 1.15, 1.3, 1.5].map((v) => [String(v), `${Math.round(v * 100)}%`]), 'pc-scale');
  const status = h('p', { class: 'dim', role: 'status' });
  const apply = btn(t('Apply display settings'), async () => {
    status.textContent = '';
    apply.disabled = true;
    try {
      const result = await app.desktop.setDisplay({ mode: mode.lastChild.value, resolution: resolution.lastChild.value, scale: Number(scale.lastChild.value) });
      if (!result?.ok) { status.textContent = t('Display settings could not be saved.'); return; }
      app.syncDisplay(result.settings);
      status.textContent = t('Display settings saved.');
    } catch { status.textContent = t('Display settings could not be saved.'); }
    finally { apply.disabled = false; }
  }, 'primary');
  const changeMode = () => { resolution.lastChild.disabled = mode.lastChild.value !== 'windowed'; };
  mode.lastChild.addEventListener('change', changeMode);
  changeMode();
  const close = app.modal(h('div', { class: 'panel pc-settings' }, h('h2', {}, t('Display')),
    mode, resolution, scale, h('p', { class: 'dim' }, t('Fullscreen modes use the current display resolution. Window sizes fit within the available desktop.')),
    status, h('div', { class: 'row-btns end' }, apply, btn(t('Done'), () => close(), ''))), { dismiss: true });
}
