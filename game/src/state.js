// Game state and rules for Yokai Lantern Duel: decks, rounds, damage, combos and effects.
// Pure logic only — rendering and timing live in render.js and main.js.
import { CARD_POOL, ELEMENTS } from './cards.js';

export const MAX_HP = 30;
export const HAND_SIZE = 5;
export const MAX_HAND = 7;
export const MOONBURST_COMBO = 3;
export const MOONBURST_DAMAGE = 6;

// Small deterministic RNG so ?seed=N replays the same shuffle (used by screenshot modes).
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A 24-card deck: the full pool plus a second copy of the eight cheapest cards.
export function buildDeck(rng) {
  const cheap = CARD_POOL.filter((c) => c.cost <= 2).slice(0, 8);
  return shuffle([...CARD_POOL, ...cheap], rng);
}

// Energy per round: 3 lanterns, +1 every three rounds, capped at 5.
export function energyForRound(round) {
  return Math.min(3 + Math.floor((round - 1) / 3), 5);
}

function makeFighter(rng) {
  return {
    hp: MAX_HP,
    deck: buildDeck(rng),
    discard: [],
    hand: [],
    shield: 0,      // points of the next hit blocked
    burnNext: 0,    // damage taken at the next round start
    lastElement: null,
  };
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    rng,
    round: 1,
    phase: 'title', // title | choosing | resolving | over
    player: makeFighter(rng),
    ai: makeFighter(rng),
    energy: energyForRound(1),
    combo: 0,
    selected: 0,
    discardedThisRound: false,
    revealed: { player: null, ai: null },
    score: 0,          // total damage the player has dealt
    moonbursts: 0,
    log: 'Choose a card to play.',
    winner: null,
  };
  drawUpTo(game.player, HAND_SIZE, rng);
  drawUpTo(game.ai, HAND_SIZE, rng);
  return game;
}

// Draw until the hand holds `target` cards (reshuffling the discard pile when the deck runs out).
export function drawUpTo(fighter, target, rng) {
  while (fighter.hand.length < target) {
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) break;
      fighter.deck = shuffle(fighter.discard, rng);
      fighter.discard = [];
    }
    fighter.hand.push(fighter.deck.pop());
  }
}

export function drawOne(fighter, rng) {
  if (fighter.hand.length >= MAX_HAND) return null;
  if (fighter.deck.length === 0) {
    if (fighter.discard.length === 0) return null;
    fighter.deck = shuffle(fighter.discard, rng);
    fighter.discard = [];
  }
  const card = fighter.deck.pop();
  fighter.hand.push(card);
  return card;
}

// Element advantage: +2 ATK when the attacker's element beats the defender's. Moon never gains or grants it.
export function advantageBonus(attackerEl, defenderEl) {
  if (attackerEl === 'moon' || defenderEl === 'moon') return 0;
  return ELEMENTS[attackerEl].beats === defenderEl ? 2 : 0;
}

// Combo grows when the played element matches the previous one; Moon matches anything and keeps the chain.
export function updateCombo(game, element) {
  const prev = game.player.lastElement;
  const matches = prev !== null && (element === prev || element === 'moon' || prev === 'moon');
  game.combo = matches ? game.combo + 1 : 1;
  if (element !== 'moon') game.player.lastElement = element;
  else if (prev === null) game.player.lastElement = 'moon';
  return game.combo;
}

// Apply damage to a fighter, honouring shield. Returns the HP actually lost.
export function applyDamage(fighter, amount) {
  let remaining = amount;
  if (fighter.shield > 0 && remaining > 0) {
    const blocked = Math.min(fighter.shield, remaining);
    fighter.shield -= blocked;
    remaining -= blocked;
  }
  fighter.hp = Math.max(0, fighter.hp - remaining);
  return remaining;
}

// Resolve one card's special effect for its owner against the foe. Returns a log fragment.
export function applyEffect(owner, foe, card, rng, ownerIsPlayer) {
  switch (card.effect) {
    case 'burn':
      foe.burnNext += 2;
      return `${card.name} sets a smouldering burn`;
    case 'heal': {
      const before = owner.hp;
      owner.hp = Math.min(MAX_HP, owner.hp + 3);
      return `${card.name} restores ${owner.hp - before} HP`;
    }
    case 'shield':
      owner.shield += 3;
      return `${card.name} raises a shield of 3`;
    case 'draw': {
      const drawn = drawOne(owner, rng);
      return drawn ? `${card.name} draws an extra card` : `${card.name} finds no card to draw`;
    }
    case 'drain': {
      const stolen = applyDamage(foe, 2);
      owner.hp = Math.min(MAX_HP, owner.hp + stolen);
      if (ownerIsPlayer) { /* score is credited by the caller via the returned amount */ }
      return `${card.name} drains ${stolen} HP`;
    }
    default:
      return '';
  }
}

// Damage one card deals to the foe's fighter through the foe's defending card.
export function cardDamage(attackCard, defendCard) {
  const bonus = advantageBonus(attackCard.element, defendCard.element);
  return { damage: Math.max(0, attackCard.atk + bonus - defendCard.def), bonus };
}

// Start-of-round upkeep: burn ticks, energy refills, hands top up. Returns log lines.
export function startRound(game) {
  const lines = [];
  for (const [fighter, label] of [[game.player, 'You'], [game.ai, 'The Trickster']]) {
    if (fighter.burnNext > 0 && fighter.hp > 0) {
      const dealt = applyDamage(fighter, fighter.burnNext);
      fighter.burnNext = 0;
      lines.push(`${label} take${label === 'You' ? '' : 's'} ${dealt} burn damage`);
      if (fighter === game.ai) game.score += dealt;
    }
  }
  game.energy = energyForRound(game.round);
  game.discardedThisRound = false;
  game.revealed = { player: null, ai: null };
  drawUpTo(game.player, HAND_SIZE, game.rng);
  drawUpTo(game.ai, HAND_SIZE, game.rng);
  game.selected = Math.min(game.selected, Math.max(0, game.player.hand.length - 1));
  game.phase = 'choosing';
  return lines;
}

export function checkWinner(game) {
  if (game.ai.hp <= 0) game.winner = 'player';
  else if (game.player.hp <= 0) game.winner = 'ai';
  if (game.winner) game.phase = 'over';
  return game.winner;
}
