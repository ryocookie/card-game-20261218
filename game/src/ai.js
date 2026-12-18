// The Festival Trickster's brain: readable priorities the player can learn and counter.
// It favours element advantage against the player's last element, heals when hurt,
// and goes for the kill when the player is weak. Its "tell" line telegraphs the plan.
import { ELEMENTS } from './cards.js';
import { advantageBonus } from './state.js';

const TELL_BY_KIND = {
  kappa: 'The kappa clutches its water dish, eyeing your Fire cards…',
  tengu: 'The tengu fans the air, hunting a Leaf card to scorch…',
  fox: 'The fox circles, waiting to pounce on a Leaf card…',
  owl: 'The owl blinks slowly, counting your Water cards…',
  cat: 'The cat crouches low, ready to spring…',
  frog: 'The frog croaks at the pond, daring your Fire cards…',
  tanuki: 'The tanuki grins and pats its belly, hiding something…',
  oni: 'The oni cracks its knuckles, spoiling for a heavy hit…',
  rabbit: 'The rabbit thumps a foot, ready to dart in…',
  lantern: 'The paper lantern sways, glowing a little brighter…',
  umbrella: 'The umbrella hops closer, splashing puddle water…',
};

// Score one candidate card for the AI. Higher is better; ties break toward the cheaper card.
export function scoreAiCard(game, card) {
  const { ai, player } = game;
  let score = card.atk * 2 + card.def;
  const lastEl = player.lastElement;
  if (lastEl && advantageBonus(card.element, lastEl) > 0) score += 5;      // counter the player's chain
  if (lastEl && ELEMENTS[lastEl].beats === card.element) score -= 4;        // avoid feeding the player
  if (card.element === 'moon') score += 1;                                   // safe wild pick
  if (ai.hp < 10 && card.effect === 'heal') score += 8;                      // heal when hurt
  if (ai.hp < 14 && card.effect === 'shield') score += 3;
  if (player.hp <= 7) score += card.atk * 2;                                 // go for the kill
  if (card.effect === 'burn') score += 2;
  if (card.effect === 'drain') score += 2;
  if (card.effect === 'draw' && ai.hand.length <= 3) score += 2;
  score -= card.cost;                                                        // prefer value
  return score;
}

// Pick the AI's card for this round from its affordable cards (energy mirrors the player's pool size).
export function chooseAiCard(game) {
  const energy = game.energy;
  const affordable = game.ai.hand
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => card.cost <= energy);
  const pool = affordable.length > 0 ? affordable : game.ai.hand.map((card, index) => ({ card, index }));
  let best = pool[0];
  let bestScore = -Infinity;
  for (const entry of pool) {
    const s = scoreAiCard(game, entry.card);
    if (s > bestScore) { bestScore = s; best = entry; }
  }
  return best; // { card, index }
}

// The tell shown before the player commits: names the AI's likely intent, honestly.
export function aiTell(game) {
  const { ai, player } = game;
  const healInHand = ai.hand.some((c) => c.effect === 'heal' && c.cost <= game.energy);
  if (ai.hp < 10 && healInHand) return 'The Trickster looks hurt — it is reaching for a healing card…';
  const lastEl = player.lastElement;
  if (lastEl && lastEl !== 'moon') {
    const counter = ai.hand.find((c) => advantageBonus(c.element, lastEl) > 0 && c.cost <= game.energy);
    if (counter) {
      const prey = ELEMENTS[lastEl].label;
      return `The Trickster is eyeing your ${prey} chain — it holds a card that beats ${prey}…`;
    }
  }
  if (player.hp <= 7) return 'The Trickster smells victory and readies its heaviest card…';
  const likely = chooseAiCard(game).card;
  return TELL_BY_KIND[likely.art] || 'The Trickster shuffles its cards, humming a festival tune…';
}
