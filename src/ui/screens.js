// Non-battle screens: title, map, reward, shop, event, rest, surgery, treasure, boss prep,
// mutation, story dialogue and run results.
import { h, clear, btn, esc } from './dom.js';
import { cardEl, cardTooltip } from './cardView.js';
import { liveScene, drawEnemyStill } from './scene.js';
import { eventPlate } from '../render/eventArt.js';
import { drawPortrait } from '../render/rig.js';
import { CARDS } from '../data/cards.js';
import { RELICS } from '../data/relics.js';
import { EVENT_MAP } from '../data/events.js';
import { MUTATIONS } from '../data/mutations.js';
import { TRAITS, NODE_TYPES } from '../data/traits.js';
import { SCENES, SPEAKERS, DEFEAT_LINES } from '../data/story.js';
import { studioSvg } from '../data/studio.js';
import { PREPARED_PLANS, MAP_DEPTHS } from '../engine/run.js';
import { drawIcon, ICON_PATHS } from '../render/icons.js';
import { starterOptions } from '../engine/progression.js';
import { runProgressView, starterRow } from './progressionView.js';
import { VERSION } from '../version.js';
import {
  t, msg, list, LANGS, lang, cardName, relicName, relicText, mutName, mutText, tagName, archName,
  adaptName, traitName, traitText, nodeName, enemyName, enemyLore, eventTitle, eventText,
  choiceLabel, choiceHint, eventResult, speakerName, speakerTitle, defeatLines as defeatLinesFor, planName, planText,
  volName, themeName, graftName, graftText,
} from '../i18n/index.js';

function iconSvg(name, cls = '') {
  const filled = ['burst', 'shield', 'heal', 'flame', 'skull', 'crown', 'coin', 'chest', 'star'].includes(name);
  return `<svg class="ico ${cls}" viewBox="-11 -11 22 22" aria-hidden="true"><path d="${ICON_PATHS[name] || ICON_PATHS.star}" class="${filled ? 'f' : 's'}"/></svg>`;
}

export function relicBadge(app, id, extra = {}) {
  const r = RELICS[id];
  const b = h('button', { class: `relic-badge r-${r.rarity}`, type: 'button', title: relicName(id), ...extra }, h('span', { class: 'rb-ico', html: app.relicIconSvg(id) }), h('span', { class: 'rb-name' }, relicName(id)));
  return b;
}

// ───────────────────────── TITLE ─────────────────────────
// Build stamp injected by tools/build.mjs; running the sources directly shows "Development build".
const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : null;

export function offlineLabel(state) {
  return state === 'ready' ? t('Available offline') : state === 'caching' ? t('Saving for offline play…') : '';
}

const wordmark = () => h('div', { class: 'logo', 'aria-label': 'SIGNAL//BREAK' }, h('span', { class: 'logo-a' }, 'SIGNAL'), h('span', { class: 'logo-sl' }, '//'), h('span', { class: 'logo-b' }, 'BREAK'));

function studioCredit(variant) {
  return h('div', { class: `studio-credit studio-${variant}`, lang: 'en', translate: 'no', html: studioSvg(variant) });
}

export function startupBrand(app, root, onDone) {
  const skip = btn(t('Skip intro'), advance, 'startup-skip');
  const plate = h('div', { class: 'startup-brand screen', 'data-phase': 'entrance' },
    h('div', { class: 'startup-plate' }, studioCredit('full')), skip);
  let live = true;
  let bus;
  const reduced = document.documentElement.classList.contains('reduced-motion');
  const cue = () => {
    if (!live || bus) return;
    app.audio.unlock();
    if (!app.audio.ctx) return;
    bus = app.audio.ctx.createGain();
    bus.connect(app.audio.sfxBus);
    app.audio.sfx('studio', { bus });
  };
  const key = (event) => {
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented || app.modalOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  };
  const frame = app.desktop ? requestAnimationFrame(cue) : 0;
  const hold = reduced ? 0 : setTimeout(() => { plate.dataset.phase = 'hold'; }, 800);
  const exit = reduced ? 0 : setTimeout(() => {
    plate.dataset.phase = 'exit';
    if (bus) app.audio.sfx('studioExit', { bus });
  }, 2400);
  const timer = setTimeout(advance, reduced ? 650 : 3200);
  clear(root).append(plate);
  plate.addEventListener('pointerdown', cue, { once: true });
  window.addEventListener('keydown', key, true);
  skip.focus({ preventScroll: true });
  function advance() {
    if (!live) return;
    live = false;
    onDone();
  }
  return () => {
    live = false;
    cancelAnimationFrame(frame);
    for (const id of [hold, exit, timer]) clearTimeout(id);
    bus?.disconnect();
    window.removeEventListener('keydown', key, true);
  };
}

function titleFrame(app, root, extraClass, ...content) {
  const canvas = h('canvas', { class: 'scene-canvas' });
  const langs = h('div', { class: 'lang-switch', role: 'group', 'aria-label': t('Language') }, ...LANGS.map((l) => {
    const b = h('button', { class: `lang-opt ${lang() === l.id ? 'on' : ''}`, type: 'button', lang: l.id, 'aria-pressed': String(lang() === l.id) }, l.name);
    b.addEventListener('click', () => app.setLanguage(l.id));
    return b;
  }));
  const el = h('div', { class: `title screen ${extraClass}` }, canvas, langs,
    h('div', { class: 'title-inner' }, wordmark(),
      h('div', { class: 'tagline' }, t('A real-time party deckbuilder')), ...content));
  clear(root).append(el);
  const scene = liveScene(canvas, { act: 1, party: true, enemy: null, dim: 0.25, left: true });
  app.audio.music('title');
  return { el, stop: () => scene.stop() };
}

export function pressStartScreen(app, root) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const prompt = btn(t('Press Start'), enter, 'title-entry primary');
  const scene = titleFrame(app, root, 'title-attract press-start', prompt,
    h('p', { class: 'start-controls' }, touch ? t('Tap to continue') : t('Press any key or click Start')));
  let leaving = false;
  function enter() {
    if (leaving || app.modalOpen()) return;
    leaving = true;
    app.show(titleScreen);
    app.layers.screen.querySelector('.title-menu button')?.focus({ preventScroll: true });
  }
  const key = (event) => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
      ['Escape', 'Tab', 'Shift', 'Alt', 'Meta', 'Control'].includes(event.key) || app.modalOpen()) return;
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest?.('button') && event.target !== prompt) return;
    event.preventDefault();
    enter();
  };
  window.addEventListener('keydown', key);
  prompt.focus({ preventScroll: true });
  return () => { window.removeEventListener('keydown', key); scene.stop(); };
}

export function titleScreen(app, root) {
  const has = app.hasSave();
  const menu = h('div', { class: 'title-menu' });
  if (has) menu.append(btn(t('Continue'), () => app.continueRun(), 'primary big', {
    title: t('An unfinished encounter restarts from its opening checkpoint.'),
  }));
  menu.append(btn(t('New Run'), () => app.newRunFlow(), has ? 'big' : 'primary big'));
  menu.append(btn(t('Museum'), () => app.openMuseum(), ''));
  menu.append(btn(t('How to Play'), () => app.howToPlay(), ''));
  menu.append(btn(t('Settings'), () => app.openSettings(), ''));
  if (app.desktop) menu.append(btn(t('Quit to Desktop'), () => app.requestDesktopQuit(), ''));
  const m = app.meta;
  const foot = h('div', { class: 'title-meta' },
    h('div', { class: 'title-foot' }, t('Runs {runs} · Wins {wins} · Best combo {n} {n|card|cards}', { runs: m.totalRuns, wins: m.wins, n: m.bestCombo })),
    h('div', { class: 'title-build' }, `v${VERSION} · `, !BUILD ? t('Development build') : BUILD.commit ? t('Build {date} · {commit}', BUILD) : t('Build {date}', BUILD)),
    h('div', { class: 'title-offline' }, offlineLabel(app.offline)),
    !app.storageHealthy() ? h('p', { class: 'title-storage', role: 'alert' }, t('Saved data could not be read. Existing records are protected.')) : null,
    h('div', { class: 'title-links' }, studioCredit('horizontal'),
      btn(t('About'), () => app.show(aboutScreen), 'title-link'),
      btn(t('Credits'), () => app.show(creditsScreen, () => app.toTitle()), 'title-link')));
  return titleFrame(app, root, 'title-entered', menu, foot).stop;
}

export function newRunDialog(app, replace = false) {
  let chosen = 'beta_badge';
  const options = starterOptions(app.meta);
  const choose = (id) => {
    chosen = id;
    for (const button of opts.children) {
      const selected = button.dataset.relic === id;
      button.classList.toggle('sel', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    app.audio.sfx('click');
  };
  const opts = h('div', { class: 'starter-list', tabindex: 0, 'aria-label': t('Starting relics') }, ...options.map((option) => starterRow(app, option, choose)));
  for (const button of opts.children) {
    button.setAttribute('aria-pressed', String(button.dataset.relic === chosen));
    button.classList.toggle('sel', button.dataset.relic === chosen);
  }
  const close = app.modal(h('div', { class: 'panel starter-panel' },
    h('h2', {}, t('New Run')),
    h('p', { class: 'dim' }, t('Choose a starting relic. More unlock through the Museum.')),
    opts,
    h('div', { class: 'row-btns' },
      btn(t('Cancel'), () => close(), ''),
      btn(t('Begin'), () => { if (app.startRun(chosen, replace)) close(); }, 'primary'))), { dismiss: true });
}

export function saveRetryScreen(app, root, retry, changed = false) {
  clear(root).append(h('div', { class: 'screen save-retry' }, h('div', { class: 'panel' },
    h('h2', {}, t('Save interrupted')),
    h('p', {}, changed ? t('This save changed in another tab. Reload the last checkpoint.') :
      t('Progress could not be saved. Check available storage and retry.')),
    changed ? btn(t('Reload last checkpoint'), () => location.reload(), 'primary') : btn(t('Retry save'), retry, 'primary'))));
}

// ───────────────────────── STORY DIALOGUE ─────────────────────────
export function storyDialog(app, lines, onDone) {
  let i = 0;
  const portrait = h('canvas', { class: 'dlg-portrait', width: 220, height: 220 });
  const name = h('div', { class: 'dlg-name' });
  const text = h('div', { class: 'dlg-text' });
  const next = h('span', { class: 'dlg-next', 'aria-hidden': 'true' }, '▶');
  const skip = h('button', { class: 'btn small dlg-skip', type: 'button' }, t('Skip'));
  const box = h('div', { class: 'dlg-box', role: 'button', tabindex: 0 }, h('div', { class: 'dlg-pframe' }, portrait), h('div', { class: 'dlg-body' }, name, text, next));
  const layer = h('div', { class: 'dialog-layer', role: 'dialog' }, h('div', { class: 'dlg-wrap' }, skip, box));
  app.layers.dialog.append(layer);
  let typing = null;
  let full = '';
  let raf = 0;
  let t0 = performance.now();
  const ctx = portrait.getContext('2d');
  const drawP = () => {
    const ln = lines[i];
    if (!ln) return;
    ctx.clearRect(0, 0, 220, 220);
    const sp = SPEAKERS[ln.who] || SPEAKERS.sys;
    ctx.fillStyle = sp.color;
    ctx.globalAlpha = 0.18;
    ctx.fillRect(0, 0, 220, 220);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 220, 220);
    ctx.clip();
    drawPortrait(ctx, ln.who, 220, 220, document.documentElement.classList.contains('reduced-motion') ? 0 : (performance.now() - t0) / 1000);
    ctx.restore();
    raf = requestAnimationFrame(drawP);
  };
  const show = () => {
    const ln = lines[i];
    const sp = SPEAKERS[ln.who] || SPEAKERS.sys;
    const title = speakerTitle(ln.who);
    name.innerHTML = `<b style="color:${sp.color}">${esc(speakerName(ln.who))}</b>${title ? `<span>${esc(title)}</span>` : ''}`;
    box.className = `dlg-box who-${ln.who}`;
    box.style.setProperty('--dialog-ink', sp.color);
    box.setAttribute('aria-label', speakerName(ln.who) + '. ' + ln.text);
    full = ln.text;
    let n = 0;
    clearInterval(typing);
    if (document.documentElement.classList.contains('reduced-motion')) { typing = null; text.textContent = full; return; }
    text.textContent = '';
    typing = setInterval(() => {
      n += 3;
      text.textContent = full.slice(0, n);
      if (n >= full.length) { clearInterval(typing); typing = null; }
    }, 16);
    app.audio.sfx('hover');
  };
  const finish = () => {
    clearInterval(typing);
    cancelAnimationFrame(raf);
    layer.remove();
    window.removeEventListener('keydown', key);
    onDone();
  };
  const advance = () => {
    if (typing) { clearInterval(typing); typing = null; text.textContent = full; return; }
    i++;
    if (i >= lines.length) finish();
    else show();
  };
  const key = (e) => { if ((e.key === ' ' || e.key === 'Enter') && e.target !== skip) { advance(); e.preventDefault(); } if (e.key === 'Escape') finish(); };
  box.addEventListener('click', advance);
  skip.addEventListener('click', (e) => { e.stopPropagation(); finish(); });
  window.addEventListener('keydown', key);
  show();
  drawP();
}

// ───────────────────────── MAP ─────────────────────────
export function partyStrip(app) {
  const run = app.run;
  // one shared HP pool for the party
  const pct = Math.round((run.d.hp / run.d.maxHp) * 100);
  return h('div', { class: `party-strip${pct < 30 ? ' low' : ''}` },
    h('div', { class: 'ps-member' }, h('span', { class: 'ps-name' }, t('PARTY')),
      h('span', { class: 'ps-bar' }, h('i', { style: { width: pct + '%' } })), h('span', { class: 'ps-hp' }, `${run.d.hp}/${run.d.maxHp}`)));
}

export function runHeader(app, title) {
  const run = app.run;
  const relics = h('div', { class: 'hdr-relics' });
  for (const id of run.d.relics) {
    const b = h('button', { class: 'relic-pip', type: 'button', title: relicName(id), 'aria-label': relicName(id), html: app.relicIconSvg(id) });
    b.addEventListener('click', () => app.showRelic(id));
    relics.append(b);
  }
  for (const m of run.d.mutations) {
    const b = h('button', { class: 'relic-pip mut', type: 'button', title: mutName(m), 'aria-label': mutName(m) }, '✶');
    b.addEventListener('click', () => app.info(mutName(m), mutText(m)));
    relics.append(b);
  }
  return h('div', { class: 'run-header' },
    h('div', { class: 'rh-title' }, h('b', {}, title || t('ACT {n}', { n: run.act })), h('span', {}, themeName(run.act))),
    partyStrip(app),
    h('div', { class: 'rh-scrap' }, h('span', { html: iconSvg('coin') }), h('b', {}, String(run.d.scrap))),
    relics,
    h('div', { class: 'rh-btns' }, btn(t('Deck'), () => app.viewDeck(), 'small'), btn('☰', () => app.pause(), 'small icon', { 'aria-label': t('Menu') })));
}

export function mapScreen(app, root) {
  const run = app.run;
  const map = run.d.map;
  const avail = new Set(run.availableNodes());
  const area = h('div', { class: 'map-area' });
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'map-edges');
  area.append(svg);
  const info = h('div', { class: 'map-info' });
  let selected = null;
  const pathSet = new Set(run.d.path);
  const posOf = (n) => [(n.depth + 0.5) / (MAP_DEPTHS + 1), n.depth === MAP_DEPTHS ? 0.5 : 0.08 + n.y * 0.84];
  const nodeEls = {};
  for (const n of map.nodes) {
    const [x, y] = posOf(n);
    const type = NODE_TYPES[n.type];
    const cur = run.d.position === n.id;
    const cls = ['map-node', `t-${n.type}`, avail.has(n.id) ? 'avail' : '', n.visited ? 'visited' : '', cur ? 'current' : ''].join(' ');
    const state = cur ? t('Current position') : n.visited ? t('Visited') : avail.has(n.id) ? t('Available route') : t('Not reachable from here');
    const b = h('button', { class: cls, type: 'button', 'data-node': n.id, style: { left: `${x * 100}%`, top: `${y * 100}%`, '--nc': type.color }, 'aria-label': `${nodeName(n.type)} · ${state}${n.trait ? ' · ' + traitName(n.trait) : ''}`, 'aria-current': cur ? 'location' : null },
      h('span', { class: 'mn-ico', html: iconSvg(type.icon) }), n.visited || cur ? h('span', { class: 'mn-state', 'aria-hidden': 'true' }, cur ? '●' : '✓') : null, n.trait ? h('span', { class: 'mn-trait', style: { background: TRAITS[n.trait].color }, title: traitName(n.trait) }) : null);
    b.addEventListener('click', () => select(n));
    nodeEls[n.id] = b;
    area.append(b);
  }
  const drawEdges = () => {
    const r = area.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    svg.innerHTML = '';
    for (const n of map.nodes) {
      const [x1, y1] = posOf(n);
      for (const eid of n.edges) {
        const m = map.nodes.find((q) => q.id === eid);
        if (!m) continue;
        const [x2, y2] = posOf(m);
        const line = document.createElementNS(svgNS, 'path');
        const ax = x1 * r.width, ay = y1 * r.height, bx = x2 * r.width, by = y2 * r.height;
        line.setAttribute('d', `M${ax},${ay} C${(ax + bx) / 2},${ay} ${(ax + bx) / 2},${by} ${bx},${by}`);
        const walked = pathSet.has(n.id) && pathSet.has(eid);
        const open = run.d.position === n.id && avail.has(eid);
      line.setAttribute('class', walked ? 'edge walked' : open ? 'edge open' : pathSet.has(n.id) ? 'edge old-fork' : 'edge');
        svg.append(line);
      }
    }
  };
  const select = (n) => {
    selected = n;
    for (const el of Object.values(nodeEls)) el.classList.remove('sel');
    for (const el of Object.values(nodeEls)) el.setAttribute('aria-pressed', String(el === nodeEls[n.id]));
    nodeEls[n.id].classList.add('sel');
    app.audio.sfx('click');
    const type = NODE_TYPES[n.type];
    const can = avail.has(n.id);
    const desc = {
      battle: t('A standard encounter. Win for Scrap and a card.'),
      elite: t('A dangerous elite. Win for a relic, more Scrap, and better cards.'),
      event: t('Something strange. Choices with real consequences.'),
      shop: t('Buy cards and relics, remove or upgrade cards.'),
      rest: t('Recover, upgrade a card, or prepare for the next big fight.'),
      surgery: t('Alter a card: re-gauge rank, recut suit, graft an effect.'),
      treasure: t('A cache: choose one of two relics.'),
      boss: t('The act boss: {boss}.', { boss: enemyName(run.d.bosses[run.act]) }),
    }[n.type];
    clear(info).append(
      h('div', { class: 'mi-head' }, h('span', { class: 'mi-ico', style: { color: type.color }, html: iconSvg(type.icon) }), h('b', {}, nodeName(n.type)), n.trait ? h('span', { class: 'mi-trait', style: { color: TRAITS[n.trait].color } }, traitName(n.trait)) : null),
      h('div', { class: 'mi-desc' }, desc),
      n.trait ? h('div', { class: 'mi-tdesc' }, traitText(n.trait)) : null,
      can ? btn(t('Travel'), () => { app.audio.sfx('map'); run.enterNode(n.id); app.save(); app.route(); }, 'primary') : h('div', { class: 'dim small' }, run.d.position === n.id ? t('Current position') : n.visited ? t('Visited') : t('Not reachable from here')));
  };
  const legend = h('div', { class: 'map-legend' }, ...Object.entries(NODE_TYPES).map(([k, nt]) => h('span', { style: { color: nt.color }, html: `${iconSvg(nt.icon)}${esc(nodeName(k))}` })));
  const routeKey = h('div', { class: 'map-route-key' }, h('span', { class: 'route-open' }, t('Available route')), h('span', { class: 'route-walked' }, t('Travelled route')));
  const el = h('div', { class: 'map screen', 'data-act': run.act }, runHeader(app), h('div', { class: 'map-body' }, area, h('div', { class: 'map-side' }, info, app.desktop ? routeKey : null, legend)));
  clear(root).append(el);
  requestAnimationFrame(drawEdges);
  const ro = new ResizeObserver(drawEdges);
  ro.observe(area);
  const firstAvail = map.nodes.find((n) => avail.has(n.id));
  if (firstAvail) select(firstAvail);
  else clear(info).append(h('div', { class: 'dim' }, t('Choose your next destination.')));
  app.audio.music('map');
  return () => ro.disconnect();
}

// ───────────────────────── REWARD ─────────────────────────
export function rewardScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  if (!p.scrapTaken) { run.takeReward('scrap'); app.save(); }
  let sel = null;
  const cards = h('div', { class: 'reward-cards' });
  const compare = app.desktop ? h('aside', { class: 'reward-comparison', 'aria-live': 'polite' }) : null;
  const takeBtn = btn(t('Take card'), () => {
    if (sel === null) return;
    run.takeReward('card', sel);
    app.audio.sfx('confirm');
    app.save();
    render();
  }, 'primary');
  const skipBtn = btn(t('Skip card'), () => { run.takeReward('skipcard'); app.save(); render(); }, '');
  const relicRow = h('div', { class: 'reward-relics' });
  const render = () => {
    clear(cards);
    p.cards.forEach((spec, i) => {
      const el = cardEl({ uid: `rw${i}`, ...spec }, { static: true });
      if (p.cardTaken) el.classList.add(p.cardPicked === i ? 'picked' : 'faded');
      if (sel === i && !p.cardTaken) el.classList.add('selected');
      el.addEventListener('click', () => { if (p.cardTaken) return; sel = i; app.audio.sfx('card', { rank: CARDS[spec.id].rank }); render(); });
      app.bindCardInspection(el, { uid: `rw${i}`, ...spec });
      cards.append(el);
    });
    takeBtn.disabled = p.cardTaken || sel === null;
    skipBtn.disabled = p.cardTaken;
    if (compare) {
      clear(compare);
      const pick = !p.cardTaken && sel !== null ? p.cards[sel] : null;
      compare.hidden = p.cardTaken || p.cards.length === 0;
      if (!pick && !compare.hidden) {
        compare.append(h('h3', {}, t('Compare cards')), h('p', {}, t('Select a card to read its effect alongside a similar card in your deck.')));
      }
      if (pick) {
        const def = CARDS[pick.id];
        const owned = run.d.deck.find((card) => card.id === pick.id)
          || run.d.deck.find((card) => { const other = CARDS[card.id]; return other.category === def.category && other.owner === def.owner && other.rank === def.rank; });
        compare.append(h('div', {}, h('h3', {}, cardName(pick.id)), h('p', { html: cardTooltip(pick) })));
        if (owned) compare.append(h('div', {}, h('h3', {}, t('In your deck: {card}', { card: cardName(owned.id) })), h('p', { html: cardTooltip(owned) })));
      }
    }
    clear(relicRow);
    if (p.relics.length) {
      relicRow.append(h('div', { class: 'rr-label' }, p.relicChoice ? t('Choose a relic') : t('Relic')));
      p.relics.forEach((id, i) => {
        const b = relicBadge(app, id);
        b.append(h('span', { class: 'rb-text' }, relicText(id)));
        if (p.relicTaken) b.classList.add(p.relicPicked === i ? 'picked' : 'faded');
        b.addEventListener('click', () => {
          if (p.relicTaken) return;
          run.takeReward('relic', i);
          app.toast(t('Relic acquired: {r}', { r: relicName(id) }));
          app.audio.sfx('confirm');
          app.save();
          render();
        });
        relicRow.append(b);
      });
    }
  };
  render();
  const cont = btn(t('Continue'), () => {
    run.finishReward();
    app.save();
    app.route();
  }, 'primary big');
  const el = h('div', { class: 'reward screen' }, runHeader(app),
    h('div', { class: 'reward-body' },
      h('h2', {}, p.boss ? t('BOSS DEFEATED') : t('VICTORY')),
      h('div', { class: 'reward-scrap', html: `${iconSvg('coin')} ${esc(t('+{n} Scrap', { n: p.scrap }))}` }),
      h('div', { class: 'reward-section' }, h('div', { class: 'rr-label' }, t('Add a card to your deck')), h('div', { class: 'reward-card-layout' }, cards, compare), h('div', { class: 'row-btns' }, skipBtn, takeBtn)),
      relicRow,
      h('div', { class: 'row-btns end' }, cont)));
  clear(root).append(el);
  app.audio.music('reward');
}

// ───────────────────────── SHOP ─────────────────────────
export function shopScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  const s = p.stock;
  const body = h('div', { class: 'shop-body' });
  const render = () => {
    clear(body);
    const cardsRow = h('div', { class: 'shop-cards' });
    s.cards.forEach((it, i) => {
      const el = cardEl({ uid: `sh${i}`, ...it.spec }, { static: true });
      const wrap = h('div', { class: `shop-item ${it.sold ? 'sold' : ''}` }, el, h('div', { class: `price ${run.d.scrap < it.price ? 'poor' : ''}` }, it.sold ? t('SOLD') : `${it.price}`));
      app.bindCardInspection(wrap, { uid: `sh${i}`, ...it.spec });
      if (!it.sold) wrap.addEventListener('click', () => {
        const r = run.shopBuy('card', i);
        app.audio.sfx(r.ok ? 'buy' : 'reject');
        if (!r.ok) app.toast(msg(r.text || 'Not enough Scrap'));
        app.save();
        render();
        refreshHeader();
      });
      cardsRow.append(wrap);
    });
    const relicRow = h('div', { class: 'shop-relics' });
    s.relics.forEach((it, i) => {
      const b = relicBadge(app, it.id);
      b.append(h('span', { class: 'rb-text' }, relicText(it.id)), h('span', { class: `price ${run.d.scrap < it.price ? 'poor' : ''}` }, it.sold ? t('SOLD') : `${it.price}`));
      if (it.sold) b.classList.add('sold');
      else b.addEventListener('click', () => {
        const r = run.shopBuy('relic', i);
        if (r.ok) app.toast(t('Relic acquired: {r}', { r: relicName(it.id) }));
        app.audio.sfx(r.ok ? 'buy' : 'reject');
        if (!r.ok) app.toast(msg(r.text || 'Not enough Scrap'));
        app.save();
        render();
        refreshHeader();
      });
      relicRow.append(b);
    });
    const svc = h('div', { class: 'shop-services' });
    const service = (kind, label, desc, price, used) => {
      const b = h('button', { class: `svc ${used ? 'sold' : ''}`, type: 'button', disabled: used || run.d.scrap < price }, h('b', {}, label), h('span', {}, desc), h('span', { class: 'price' }, used ? t('USED') : String(price)));
      b.addEventListener('click', async () => {
        if (kind === 'heal') {
          const r = run.shopBuy('heal');
          app.audio.sfx(r.ok ? 'heal' : 'reject');
        } else {
          const r = run.shopBuy(kind);
          if (!r.ok) { app.toast(msg(r.text)); return; }
          let action = kind;
          if (kind === 'surgery') {
            action = await app.chooseSurgeryOp(s.grafts);
            if (!action) return;
          }
          const filter = (inst) => run.canApplySelect(kind === 'remove' ? 'remove' : kind === 'upgrade' ? 'upgrade' : action, inst);
          const uid = await app.selectCard({ title: label, filter, confirm: label, preview: kind === 'upgrade' });
          if (!uid) return;
          if (run.shopService(kind, uid, action)) app.audio.sfx('buy');
        }
        app.save();
        render();
        refreshHeader();
      });
      return b;
    };
    svc.append(
      service('remove', t('Remove a card'), t('Thin your deck'), s.removePrice, s.removeUsed),
      service('upgrade', t('Upgrade a card'), t('Improve its numbers'), s.upgradePrice, s.upgradeUsed),
      service('surgery', t('Card surgery'), t('Recut, re-gauge or graft'), s.surgeryPrice, s.surgeryUsed),
      service('heal', t('Patch up'), t('Heal party 30%'), s.healPrice, s.healUsed));
    body.append(h('div', { class: 'shop-label' }, t('Cards')), cardsRow, h('div', { class: 'shop-label' }, t('Relics')), relicRow, h('div', { class: 'shop-label' }, t('Services')), svc);
  };
  const headerSlot = h('div', {});
  const refreshHeader = () => clear(headerSlot).append(runHeader(app, t('SHOP')));
  refreshHeader();
  render();
  const el = h('div', { class: 'shop screen' }, headerSlot,
    h('div', { class: 'shop-wrap' }, h('div', { class: 'shop-keeper' }, h('div', { class: 'sk-name' }, t('Gerald\'s Discount Relays')), h('div', { class: 'sk-line' }, p.stock.disc < 1 ? t('"Scrap Cache special! Everything 20% off. Don\'t tell Ozmund."') : t('"Everything here was cut from the game. Lovingly."'))), body,
      h('div', { class: 'row-btns end' }, btn(t('Leave'), () => { run.leaveNode(); app.save(); app.route(); }, 'primary'))));
  clear(root).append(el);
  app.audio.music('map');
}

// ───────────────────────── EVENT ─────────────────────────
export function eventScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  const ev = EVENT_MAP[p.eventId];
  const canvas = h('canvas', { class: 'event-art' });
  const body = h('div', { class: 'event-body' });
  const render = () => {
    clear(body);
    const result = () => eventResult(ev.id, p.result.choice, p.result.text);
    body.append(h('h2', {}, eventTitle(ev.id)), h('p', { class: 'event-text' }, eventText(ev.id)));
    if (!p.result || p.result.repeat) {
      if (p.result && p.result.repeat) body.append(h('p', { class: 'event-result' }, result()));
      const list = h('div', { class: 'event-choices' });
      ev.choices.forEach((ch, i) => {
        const req = run.eventChoiceReq(i);
        const b = h('button', { class: 'choice', type: 'button', disabled: req !== true }, h('b', {}, choiceLabel(ev.id, i)), h('span', {}, req === true ? choiceHint(ev.id, i) : msg(req)));
        b.addEventListener('click', () => {
          const r = run.eventChoose(i);
          if (r && r.error) { app.toast(msg(r.error)); return; }
          app.audio.sfx('confirm');
          app.save();
          handleSelect();
        });
        list.append(b);
      });
      if (p.result && p.result.repeat) list.append(btn(t('Leave'), () => { run.leaveNode(); app.save(); app.route(); }, ''));
      body.append(list);
    } else {
      body.append(h('p', { class: 'event-result' }, result()));
      if (p.result.offer) {
        const row = h('div', { class: 'reward-cards' });
        p.result.offer.forEach((spec, i) => {
          const el = cardEl({ uid: `of${i}`, ...spec }, { static: true });
          el.addEventListener('click', () => { run.takeOfferCard(i); app.audio.sfx('confirm'); app.save(); render(); });
          row.append(el);
        });
        body.append(h('div', { class: 'rr-label' }, app.desktop ? t('Choose one') : t('Choose one (tap)')), row, btn(t('Skip'), () => { p.result.offer = null; app.save(); render(); }, 'small'));
      } else body.append(h('div', { class: 'row-btns end' }, btn(t('Continue'), () => { run.leaveNode(); app.save(); app.route(); }, 'primary')));
    }
  };
  const handleSelect = async () => {
    if (p.select) {
      const sel = p.select;
      const uid = await app.selectCard({ title: msg(sel.title), filter: (inst) => run.canApplySelect(sel.action, inst), confirm: t('Confirm'), preview: sel.action === 'upgrade', action: sel.action, cancelable: !sel.required });
      if (uid) run.applySelect(sel.action, uid);
      else run.cancelSelect();
      app.save();
    }
    render();
  };
  const el = h('div', { class: 'event screen' }, runHeader(app, t('EVENT')), h('div', { class: 'event-wrap' }, h('div', { class: 'event-art-wrap' }, canvas), body));
  clear(root).append(el);
  const stopPlate = eventPlate(canvas, ev.id, run.act);
  if (p.select) handleSelect();
  else render();
  app.audio.music('event');
  return stopPlate;
}

// ───────────────────────── REST ─────────────────────────
export function restScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  const canvas = h('canvas', { class: 'scene-canvas' });
  const body = h('div', { class: 'rest-body' });
  const render = (note) => {
    clear(body);
    body.append(h('h2', {}, t('Furnace Rest')), h('p', { class: 'dim' }, p.quiet ? t('Quiet Channel: recovery heals 45%.') : t('The furnace hums. Choose one.')));
    if (p.done) {
      body.append(h('p', { class: 'event-result' }, note ? msg(note) : t('You feel ready to move on.')), h('div', { class: 'row-btns end' }, btn(t('Continue'), () => { run.leaveNode(); app.save(); app.route(); }, 'primary')));
      return;
    }
    const opts = [
      ['recover', t('Recover'), t('Heal the party {n}% of max HP.', { n: p.quiet ? 45 : 30 }), 'heal'],
      ['tune', t('Tune-up'), t('Upgrade a card of your choice.'), 'wrench'],
      ['fortify', t('Fortify'), t('Next Elite or Boss: start with 12 Guard and 2 Momentum.'), 'shield'],
      ['overdrive', t('Overdrive'), t('Upgrade 2 random cards. The party loses 15% of current HP.'), 'bolt'],
    ];
    const list = h('div', { class: 'rest-opts' });
    for (const [k, name, desc, ic] of opts) {
      const why = run.restAvailable(k);
      const b = h('button', { class: 'rest-opt', type: 'button', disabled: why !== true }, h('span', { class: 'ro-ico', html: iconSvg(ic) }), h('b', {}, name), h('span', {}, why === true ? desc : msg(why)));
      b.addEventListener('click', async () => {
        if (k === 'tune') {
          const uid = await app.selectCard({ title: t('Upgrade a card'), filter: (inst) => !inst.up, confirm: t('Upgrade'), preview: true, cancelable: true });
          if (!uid) return;
          run.applySelect('upgrade', uid);
          p.done = 'tune';
          app.audio.sfx('confirm');
          app.save();
          render(t('A card is sharpened by the furnace light.'));
          return;
        }
        const r = run.restChoose(k);
        app.audio.sfx(k === 'recover' ? 'heal' : 'confirm');
        app.save();
        render(r && r.text);
        refreshHeader();
      });
      list.append(b);
    }
    body.append(list);
  };
  const headerSlot = h('div', {});
  const refreshHeader = () => clear(headerSlot).append(runHeader(app, t('REST')));
  refreshHeader();
  const el = h('div', { class: 'rest screen' }, headerSlot, h('div', { class: 'rest-wrap' }, h('div', { class: 'rest-art' }, canvas), body));
  clear(root).append(el);
  render();
  const sc = liveScene(canvas, { act: run.act, party: true, dim: 0.1 });
  app.audio.music('map');
  return () => sc.stop();
}

// ───────────────────────── SURGERY ─────────────────────────
export function surgeryScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  const body = h('div', { class: 'surgery-body' });
  const render = (note) => {
    clear(body);
    body.append(h('h2', {}, t('Card Surgery')), h('p', { class: 'dim' }, t('Alter a card permanently. First operation free, a second costs 40 Scrap. Operations used: {n}/2.', { n: p.ops })));
    if (note) body.append(h('p', { class: 'event-result' }, note));
    if (p.ops < 2) {
      const ops = [
        ['rankup', t('Re-gauge +1'), t('Raise a card\'s rank by 1.')],
        ['rankdown', t('Re-gauge −1'), t('Lower a card\'s rank by 1.')],
        ['recut', t('Recut suit'), t('Switch a card between A and B.')],
        ['ex', t('Stamp EX (+50)'), t('Make a card EX (fits any suit).')],
        ...p.grafts.map((g) => [`graft:${g}`, t('Graft: {g}', { g: graftName(g) }), graftText(g)]),
      ];
      const list = h('div', { class: 'surgery-ops' });
      for (const [action, name, desc] of ops) {
        const cost = run.surgeryCost(action);
        const b = h('button', { class: 'choice', type: 'button', disabled: run.d.scrap < cost }, h('b', {}, `${name} · ${cost ? t('{n} Scrap', { n: cost }) : t('free')}`), h('span', {}, desc));
        b.addEventListener('click', async () => {
          const uid = await app.selectCard({ title: name, filter: (inst) => run.canApplySelect(action, inst), confirm: t('Operate'), action, cancelable: true });
          if (!uid) return;
          const r = run.surgeryApply(uid, action);
          app.audio.sfx(r.ok ? 'confirm' : 'reject');
          if (!r.ok) app.toast(msg(r.text));
          app.save();
          render(r.ok ? t('{card} altered.', { card: cardName(run.card(uid) ? run.card(uid).id : 'glitch') }) : null);
          refreshHeader();
        });
        list.append(b);
      }
      body.append(list);
    }
    body.append(h('div', { class: 'row-btns end' }, btn(t('Leave'), () => { run.leaveNode(); app.save(); app.route(); }, 'primary')));
  };
  const headerSlot = h('div', {});
  const refreshHeader = () => clear(headerSlot).append(runHeader(app, t('SURGERY')));
  refreshHeader();
  render();
  clear(root).append(h('div', { class: 'surgery screen' }, headerSlot, h('div', { class: 'surgery-wrap' }, body)));
  app.audio.music('map');
}

// ───────────────────────── TREASURE ─────────────────────────
export function treasureScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  const body = h('div', { class: 'treasure-body' });
  const render = () => {
    clear(body);
    body.append(h('h2', {}, t('Scrap Cache')), h('p', { class: 'dim' }, t('Choose one relic. +{n} Scrap either way.', { n: p.scrap })));
    const row = h('div', { class: 'reward-relics' });
    p.relics.forEach((id, i) => {
      const b = relicBadge(app, id);
      b.append(h('span', { class: 'rb-text' }, relicText(id)));
      if (p.taken) b.classList.add(run.hasRelic(id) ? 'picked' : 'faded');
      b.addEventListener('click', () => { if (run.treasureTake(i)) { app.toast(t('Relic acquired: {r}', { r: relicName(id) })); app.audio.sfx('confirm'); app.save(); render(); } });
      row.append(b);
    });
    body.append(row, h('div', { class: 'row-btns end' }, btn(p.taken ? t('Continue') : t('Leave (take Scrap only)'), () => { run.leaveNode(); app.save(); app.route(); }, 'primary')));
  };
  render();
  clear(root).append(h('div', { class: 'treasure screen' }, runHeader(app, t('CACHE')), h('div', { class: 'surgery-wrap' }, body)));
}

// ───────────────────────── BOSS PREP ─────────────────────────
export function bossPrepScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  const canvas = h('canvas', { class: 'boss-art', width: 360, height: 360 });
  const body = h('div', { class: 'boss-body' });
  const plans = h('div', { class: 'prep-plans' });
  for (const plan of PREPARED_PLANS) {
    const b = h('button', { class: 'choice', type: 'button' }, h('b', {}, t('Prepared · {plan}', { plan: planName(plan.id) })), h('span', {}, planText(plan.id)));
    b.addEventListener('click', () => choose('prepared', plan.id));
    plans.append(b);
  }
  const choose = (kind, planId) => {
    const r = run.chooseBossPrep(kind, planId);
    if (!r) return;
    app.audio.sfx('confirm');
    app.save();
    app.route();
  };
  body.append(h('div', { class: 'boss-title' }, h('span', { class: 'dim' }, t('ACT {n} BOSS', { n: run.act })), h('h2', {}, enemyName(p.bossId))), h('p', { class: 'dim' }, enemyLore(p.bossId)), h('div', { class: 'rr-label' }, t('Choose your approach')), plans);
  clear(root).append(h('div', { class: 'bossprep screen' }, runHeader(app, t('BOSS')), h('div', { class: 'boss-wrap' }, h('div', { class: 'boss-art-wrap' }, canvas), body)));
  drawEnemyStill(canvas, p.bossId, 1.2);
  app.audio.music('boss');
}

// ───────────────────────── MUTATION ─────────────────────────
export function mutationScreen(app, root) {
  const run = app.run;
  const p = run.d.pending;
  const list = h('div', { class: 'mut-list' });
  for (const id of p.options) {
    const tag = MUTATIONS[id].tag;
    const b = h('button', { class: 'mut-card', type: 'button' }, h('span', { class: 'mut-star' }, '✶'), h('b', {}, mutName(id)), h('span', {}, mutText(id)), tag ? h('span', { class: 'mut-tag' }, tagName(tag)) : null);
    b.addEventListener('click', () => {
      run.chooseMutation(id);
      app.audio.sfx('finisher');
      app.save();
      app.route();
    });
    list.append(b);
  }
  clear(root).append(h('div', { class: 'mutation screen' }, runHeader(app, t('MUTATION')), h('div', { class: 'surgery-wrap' },
    h('h2', {}, t('The game mutates around you')), h('p', { class: 'dim' }, t('Choose one permanent build mutation for this run.')), list)));
  app.audio.music('map');
}

// ───────────────────────── RESULTS ─────────────────────────
export function resultsScreen(app, root, summary) {
  const win = summary.result === 'victory';
  app.audio.music(win ? 'victory' : 'defeat');
  const canvas = h('canvas', { class: 'scene-canvas' });
  const stat = (k, v) => h('div', { class: 'stat-row' }, h('span', {}, k), h('b', {}, String(v)));
  const bosses = summary.bosses.map((b) => enemyName(b)).join(', ') || t('None');
  const decisions = h('div', { class: 'decisions' }, ...summary.decisions.map((d) => h('div', { class: 'ev' }, decisionText(d))));
  const body = h('div', { class: 'results-body' },
    h('h1', { class: win ? 'win' : 'lose' }, win ? t('CORE STABILIZED') : t('RUN ENDED')),
    h('div', { class: 'score' }, t('Score {n}', { n: summary.score })),
    h('div', { class: 'stats-grid' },
      stat(t('Act reached'), summary.act), stat(t('Floors'), summary.floors), stat(t('Bosses defeated'), bosses), stat(t('Elites'), summary.elites),
      stat(t('Build'), archName(summary.archetype)), stat(t('Deck size'), summary.deckSize), stat(t('Combos'), summary.combos), stat(t('Perfects'), summary.perfect),
      stat(t('Cash Outs'), summary.cashouts), stat(t('Finishers'), summary.finishers), stat(t('Longest combo'), t('{n} {n|card|cards}', { n: summary.longest })), stat(t('Biggest hit'), summary.maxHit),
      stat(t('EX Combos'), t('{n} · {r} {r|recipe|recipes}', { n: summary.ex || 0, r: (summary.exRecipes || []).length }))),
    decisions,
    runProgressView(summary.progress),
    h('div', { class: 'row-btns' }, btn(t('Museum'), () => app.openMuseum(), ''), btn(t('Title'), () => app.toTitle(), ''), btn(t('New Run'), () => app.newRunFlow(), 'primary')));
  clear(root).append(h('div', { class: 'results screen' }, canvas, body));
  const sc = liveScene(canvas, { act: win ? 3 : 1, party: true, partyPose: win ? 'victory' : 'idle', dim: 0.45 });
  return () => sc.stop();
}

// ───────────────────────── CREDITS ─────────────────────────
// Rolls after the ending (then the results screen) and opens from the title screen. Fonts are
// credited as their licenses ask; proper names are marked translate="no".
const FONT_CREDITS = [
  ['Barlow Condensed', 'Jeremy Tribby'],
  ['Big Shoulders Display', 'Patric King, Chicago Design System'],
  ['Spectral', 'Production Type'],
  ['Fira Sans Extra Condensed', 'Carrois Apostrophe, Mozilla'],
  ['Oswald', 'Vernon Adams, Kalapi Gajjar, Cyreal'],
];

function fontLicensesButton(app) {
  const notices = document.getElementById('sb-font-notices')?.content.textContent;
  return notices && btn(t('Font licenses'), () => {
    const close = app.modal(h('div', { class: 'panel wide' }, h('h2', {}, t('Font licenses')),
      h('pre', { class: 'font-notices', translate: 'no', style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, notices),
      h('div', { class: 'row-btns end' }, btn(t('Close'), () => close(), 'primary'))), { dismiss: true });
  }, '');
}

export function aboutScreen(app, root) {
  const canvas = h('canvas', { class: 'scene-canvas' });
  const panel = h('div', { class: 'panel about-panel' },
    h('h2', {}, t('About')),
    wordmark(),
    h('div', { class: 'cr-version' }, t('Version {v}', { v: VERSION })),
    studioCredit('full'),
    h('div', { class: 'row-btns' }, fontLicensesButton(app), btn(t('Back'), () => app.toTitle(), 'primary')));
  clear(root).append(h('div', { class: 'about screen' }, canvas, panel));
  const sc = liveScene(canvas, { act: 1, party: true, dim: 0.6 });
  panel.querySelector('.primary').focus({ preventScroll: true });
  return () => sc.stop();
}

export function creditsScreen(app, root, onDone) {
  const canvas = h('canvas', { class: 'scene-canvas' });
  const name = (text) => h('span', { translate: 'no' }, text);
  const row = (a, b) => h('div', { class: 'cr-row' }, h('b', {}, a), h('span', {}, b));
  const section = (title, ...rows) => h('section', { class: 'cr-sec' }, h('h3', {}, title), ...rows);
  const roll = h('div', { class: 'credits-roll' },
    wordmark(),
    h('div', { class: 'cr-version' }, t('Version {v}', { v: VERSION })),
    studioCredit('vertical'),
    section(t('Cast'), ...['gran', 'dev', 'V', 'C', 'S'].map((who) => row(speakerName(who), speakerTitle(who)))),
    section(t('Fonts'), ...FONT_CREDITS.map(([font, by]) => row(name(font), name(by))), h('div', { class: 'cr-note', translate: 'no' }, 'SIL Open Font License 1.1')),
    h('blockquote', { class: 'cr-quote' }, h('p', {}, t('The credits are short. So is the team. Thank you for finishing my game.')), h('cite', {}, speakerName('dev'))),
    h('div', { class: 'cr-thanks' }, t('Thank you for playing.')));
  const view = h('div', { class: 'credits-view' }, roll);
  const done = btn(t('Continue'), () => { finish(); }, 'primary');
  let finished = false;
  const finish = () => { if (finished) return; finished = true; onDone(); };
  const el = h('div', { class: 'credits screen' }, canvas, view, h('div', { class: 'credits-foot' }, fontLicensesButton(app), done));
  clear(root).append(el);
  // the roll scrolls up at a reading pace; with reduced motion it stays put and scrolls by hand
  const reduced = document.documentElement.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) {
    // from just below the view up to where the closing thanks sits in the middle, and it stays there
    const thanks = roll.lastElementChild;
    const from = view.clientHeight;
    const to = Math.min(0, view.clientHeight / 2 - thanks.offsetTop - thanks.offsetHeight / 2);
    roll.style.setProperty('--roll-from', `${from}px`);
    roll.style.setProperty('--roll-to', `${to}px`);
    roll.style.setProperty('--roll-dur', `${Math.max(10, (from - to) / 45).toFixed(1)}s`);
    roll.classList.add('rolling');
  } else view.classList.add('settled');
  const sc = liveScene(canvas, { act: 3, party: true, partyPose: 'victory', dim: 0.6 });
  app.audio.music('title');
  return () => sc.stop();
}

export function defeatLines(app) {
  const n = app.meta.defeats || 0;
  return defeatLinesFor(n % DEFEAT_LINES.length);
}

// One line per boss fight for the results screen and the Museum. Older records stored display text.
export function decisionText(d) {
  const prep = d.planId ? (d.prep === 'volatile' ? volName(d.planId) : planName(d.planId)) : d.plan;
  const plan = d.rareCard ? t('{plan} (gained {card})', { plan: prep, card: cardName(d.rareCard) }) : prep;
  const adapted = d.adapt ? adaptName(d.adapt) : d.adaptation;
  const parts = [t('Act {n}: {boss}', { n: d.act, boss: enemyName(d.boss) }), `${d.prep === 'volatile' ? t('volatile') : t('prepared')} (${plan})`];
  if (adapted) parts.push(t('adapted: {a}', { a: adapted }));
  if (d.mutation) parts.push(t('mutation: {m}', { m: mutName(d.mutation) }));
  parts.push(d.result === 'victory' ? t('victory') : t('defeat'));
  return parts.join(' · ');
}

export { SCENES, drawIcon };
