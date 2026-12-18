// DOM rendering for Yokai Lantern Duel: cards, hands, HP bars, lantern pips and screens.
// Reads game state, never changes it. Input wiring lives in main.js.
import { CARD_POOL, ELEMENTS, EFFECT_TEXT, elementIcon, yokaiArt } from './cards.js';
import { MAX_HP, MOONBURST_COMBO } from './state.js';

const $ = (id) => document.getElementById(id);

// Build one card face: cost badge, yokai art, element tag, big ATK/DEF numerals, effect text.
export function cardElement(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card ${card.element}${opts.extraClass ? ' ' + opts.extraClass : ''}`;
  if (opts.tilt !== undefined) el.style.setProperty('--tilt', `${opts.tilt}deg`);
  el.innerHTML = `
    <div class="cost-badge" title="Energy cost">${card.cost}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-art">${yokaiArt(card.art, card.element)}</div>
    <div class="card-stats">
      <span class="stat atk"><small>ATK</small> ${card.atk}</span>
      <span class="element-tag">${elementIcon(card.element)}${ELEMENTS[card.element].label}</span>
      <span class="stat def"><small>DEF</small> ${card.def}</span>
    </div>
    <div class="card-effect">${EFFECT_TEXT[card.effect] || ''}</div>
    ${opts.keyLabel ? `<div class="card-key">[${opts.keyLabel}]</div>` : ''}`;
  return el;
}

function statusTags(fighter) {
  const tags = [];
  if (fighter.shield > 0) tags.push(`Shield ${fighter.shield}`);
  if (fighter.burnNext > 0) tags.push(`Burn ${fighter.burnNext}`);
  return tags.join(' · ');
}

function renderFighter(prefix, fighter) {
  $(`${prefix}-hp-num`).textContent = `${fighter.hp} / ${MAX_HP} HP`;
  const fill = $(`${prefix}-hp-fill`);
  fill.style.width = `${(fighter.hp / MAX_HP) * 100}%`;
  fill.classList.toggle('low', fighter.hp <= 8);
  $(`${prefix}-deck`).textContent = `Deck ${fighter.deck.length} · Discard ${fighter.discard.length}`;
  $(`${prefix}-status`).textContent = statusTags(fighter);
}

function pips(container, lit, total, litClass) {
  container.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const pip = document.createElement('span');
    pip.className = `pip${i < lit ? ' ' + litClass : ''}`;
    container.appendChild(pip);
  }
}

// Full battle-screen render from state. `handlers.onSelect(i)` wires hand clicks.
export function renderBattle(game, handlers) {
  renderFighter('player', game.player);
  renderFighter('ai', game.ai);
  $('round-label').textContent = `Round ${game.round}`;
  $('score-label').textContent = `Score ${game.score}`;
  $('battle-log').textContent = game.log;

  const aiHand = $('ai-hand');
  aiHand.innerHTML = '';
  for (let i = 0; i < game.ai.hand.length; i++) {
    const back = document.createElement('div');
    back.className = 'card-back';
    aiHand.appendChild(back);
  }

  const hand = $('player-hand');
  hand.innerHTML = '';
  const tiltFor = () => 0;
  game.player.hand.forEach((card, i) => {
    const el = cardElement(card, { tilt: tiltFor(i, game.player.hand.length), keyLabel: i + 1 });
    el.classList.add('deal-in');
    el.style.animationDelay = `${i * 60}ms`;
    if (i === game.selected && game.phase === 'choosing') el.classList.add('selected');
    if (card.cost > game.energy) el.classList.add('unaffordable');
    el.addEventListener('click', () => handlers.onSelect(i));
    hand.appendChild(el);
  });

  renderReveal('reveal-player', game.revealed.player, 'slide-in');
  renderReveal('reveal-ai', game.revealed.ai, 'flip-in');

  pips($('energy-lanterns'), game.energy, 5, 'lit');
  $('energy-num').textContent = String(game.energy);
  pips($('combo-lanterns'), Math.min(game.combo, MOONBURST_COMBO), MOONBURST_COMBO, 'combo-lit');

  const burstBtn = $('btn-moonburst');
  const ready = game.combo >= MOONBURST_COMBO && game.phase === 'choosing';
  burstBtn.disabled = !ready;
  burstBtn.classList.toggle('ready', ready);
  $('btn-play').disabled = game.phase !== 'choosing';
  $('btn-discard').disabled = game.phase !== 'choosing' || game.discardedThisRound;
}

export function renderReveal(slotId, card, animClass) {
  const slot = $(slotId);
  slot.innerHTML = '';
  if (!card) {
    slot.className = 'reveal-card empty';
    slot.textContent = '—';
    return;
  }
  slot.className = 'reveal-card';
  slot.appendChild(cardElement(card, { extraClass: animClass }));
}

// Floating damage/heal number over a reveal slot.
export function showPop(popId, text, heal = false) {
  const pop = $(popId);
  pop.textContent = text;
  pop.className = `dmg-pop${heal ? ' heal' : ''}`;
  void pop.offsetWidth; // restart the animation
  pop.classList.add('show');
}

export function setTell(text) {
  $('ai-tell').textContent = text;
}

export function setMoonburstOverlay(visible) {
  $('moonburst-overlay').classList.toggle('hidden', !visible);
}

// Show one of the three screens: 'title' | 'battle' | 'end'.
export function showScreen(name) {
  for (const key of ['title', 'battle', 'end']) {
    $(`screen-${key}`).classList.toggle('hidden', key !== name);
  }
}

export function renderEnd(game) {
  const won = game.winner === 'player';
  const title = $('end-title');
  title.textContent = won ? 'Victory!' : 'Defeat…';
  title.classList.toggle('defeat', !won);
  $('end-sub').textContent = won
    ? 'The festival lanterns blaze in your honour, Lantern Keeper!'
    : 'The Trickster dances off into the night… but the lanterns still burn for a rematch.';
  const stats = [
    [`${game.round}`, 'Rounds played'],
    [`${game.score}`, 'Damage dealt'],
    [`${game.moonbursts}`, 'Moonbursts'],
    [`${game.player.hp} HP`, 'Your remaining HP'],
  ];
  $('end-stats').innerHTML = stats
    .map(([v, n]) => `<div class="stat-box"><div class="stat-value">${v}</div><div class="stat-name">${n}</div></div>`)
    .join('');
  renderEndCards();
}

// Four sample cards fanned on the title screen, one per element.
export function renderTitleCards(cards) {
  const row = $('title-cards');
  row.innerHTML = '';
  cards.forEach((card) => row.appendChild(cardElement(card, { tilt: 0 })));
}

// One representative card per element, shown on the end screen so it reads as a complete set.
export function renderEndCards() {
  const row = $('end-cards');
  if (!row) return;
  row.innerHTML = '';
  const ids = ['ember-fox', 'pond-kappa', 'fern-fox', 'crescent-cat'];
  ids.forEach((id) => {
    const card = CARD_POOL.find((c) => c.id === id);
    if (card) row.appendChild(cardElement(card, { tilt: 0, extraClass: 'mini' }));
  });
}
