// Yokai Lantern Duel — entry point: input wiring, turn flow, screens and screenshot modes.
// Rules live in state.js, the opponent in ai.js, drawing in render.js, sound in audio.js.
import { CARD_POOL } from './cards.js';
import {
  createGame, startRound, cardDamage, applyDamage, applyEffect, updateCombo,
  checkWinner, drawOne, MOONBURST_COMBO, MOONBURST_DAMAGE,
} from './state.js';
import { chooseAiCard, aiTell } from './ai.js';
import {
  renderBattle, renderEnd, renderTitleCards, showScreen, showPop, setTell, setMoonburstOverlay,
} from './render.js';
import { sfx, unlockAudio, setAudioEnabled } from './audio.js';

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const baseSeed = Number.isFinite(seedParam) ? seedParam : 20261218;

if (shotMode) setAudioEnabled(false);

let game = createGame(baseSeed);
const handlers = { onSelect: (i) => selectCard(i) };

function render() {
  renderBattle(game, handlers);
}

// Keep the 1280x720 stage fitted to the window without distorting it.
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function startGame(seed) {
  game = createGame(seed);
  game.phase = 'choosing';
  game.log = 'Round 1 — pick a card. Fire beats Leaf, Leaf beats Water, Water beats Fire!';
  showScreen('battle');
  setTell(aiTell(game));
  render();
}

function selectCard(i) {
  if (game.phase !== 'choosing' || i < 0 || i >= game.player.hand.length) return;
  game.selected = i;
  unlockAudio();
  sfx.select();
  render();
}

function later(ms, fn) {
  const current = game;
  setTimeout(() => { if (game === current) fn(); }, ms);
}

function finishIfWinner() {
  if (!checkWinner(game)) return false;
  render();
  later(900, () => {
    renderEnd(game);
    showScreen('end');
    if (game.winner === 'player') sfx.win(); else sfx.lose();
  });
  return true;
}

// One card striking through the foe's defending card, with pop numbers and effect text.
function strike(attacker, defender, attackCard, defendCard, popId, attackerIsPlayer) {
  const { damage, bonus } = cardDamage(attackCard, defendCard);
  const dealt = applyDamage(defender, damage);
  if (attackerIsPlayer) game.score += dealt;
  showPop(popId, dealt > 0 ? `-${dealt}` : 'Blocked!');
  if (dealt > 0) sfx.hit(); else sfx.blocked();
  const adv = bonus > 0 ? ' (element advantage +2!)' : '';
  return `${attackCard.name} deals ${dealt} damage${adv}`;
}

function applyCardEffect(owner, foe, card, ownerPopId, ownerIsPlayer) {
  const foeHpBefore = foe.hp;
  const ownerHpBefore = owner.hp;
  const text = applyEffect(owner, foe, card, game.rng, ownerIsPlayer);
  if (ownerIsPlayer && foe.hp < foeHpBefore) game.score += foeHpBefore - foe.hp;
  if (owner.hp > ownerHpBefore) { showPop(ownerPopId, `+${owner.hp - ownerHpBefore} HP`, true); sfx.heal(); }
  if (card.effect === 'draw') sfx.draw();
  return text;
}

function playSelected() {
  if (game.phase !== 'choosing') return;
  unlockAudio();
  const card = game.player.hand[game.selected];
  if (!card) return;
  if (card.cost > game.energy) {
    game.log = `${card.name} costs ${card.cost} energy — you have ${game.energy}. Pick a cheaper card or discard.`;
    render();
    return;
  }
  game.phase = 'resolving';
  game.energy -= card.cost;
  game.player.hand.splice(game.selected, 1);
  game.revealed.player = card;
  const comboNow = updateCombo(game, card.element);

  const aiPick = chooseAiCard(game);
  game.ai.hand.splice(aiPick.index, 1);
  game.revealed.ai = aiPick.card;
  game.ai.lastElement = aiPick.card.element;

  game.log = comboNow >= MOONBURST_COMBO
    ? `Combo x${comboNow}! Your Moonburst lanterns blaze — press Space any time this round!`
    : `You play ${card.name}. The Trickster reveals ${aiPick.card.name}!`;
  sfx.play();
  render();
  later(250, () => sfx.flip());

  later(750, () => {
    const hitText = strike(game.player, game.ai, card, aiPick.card, 'pop-ai', true);
    render();
    if (finishIfWinner()) return;
    later(650, () => {
      const fxText = applyCardEffect(game.player, game.ai, card, 'pop-player', true);
      game.log = fxText ? `${hitText}. ${fxText}.` : `${hitText}.`;
      render();
      if (finishIfWinner()) return;
      later(700, () => {
        const aiHit = strike(game.ai, game.player, aiPick.card, card, 'pop-player', false);
        render();
        if (finishIfWinner()) return;
        later(650, () => {
          const aiFx = applyCardEffect(game.ai, game.player, aiPick.card, 'pop-ai', false);
          game.log = aiFx ? `${aiHit}. ${aiFx}.` : `${aiHit}.`;
          render();
          if (finishIfWinner()) return;
          later(750, () => nextRound(card, aiPick.card));
        });
      });
    });
  });
}

function nextRound(playerCard, aiCard) {
  game.player.discard.push(playerCard);
  game.ai.discard.push(aiCard);
  game.round += 1;
  const lines = startRound(game);
  if (finishIfWinner()) return;
  const comboNote = game.combo >= MOONBURST_COMBO ? ' Moonburst is ready (Space)!' : '';
  game.log = lines.length > 0
    ? `${lines.join('. ')}. Round ${game.round} — choose your card.${comboNote}`
    : `Round ${game.round} — choose your card.${comboNote}`;
  setTell(aiTell(game));
  render();
}

function useMoonburst() {
  if (game.phase !== 'choosing' || game.combo < MOONBURST_COMBO) return;
  unlockAudio();
  game.phase = 'resolving';
  game.combo = 0;
  game.moonbursts += 1;
  setMoonburstOverlay(true);
  sfx.moonburst();
  const dealt = applyDamage(game.ai, MOONBURST_DAMAGE);
  game.score += dealt;
  showPop('pop-ai', `-${dealt}`);
  game.log = `MOONBURST! The full moon crashes down for ${dealt} damage!`;
  render();
  later(1200, () => {
    setMoonburstOverlay(false);
    if (finishIfWinner()) return;
    game.phase = 'choosing';
    game.log = 'The moon fades. Now play a card to finish the round.';
    render();
  });
}

function discardSelected() {
  if (game.phase !== 'choosing' || game.discardedThisRound) return;
  unlockAudio();
  const card = game.player.hand[game.selected];
  if (!card) return;
  game.player.hand.splice(game.selected, 1);
  game.player.discard.push(card);
  const drawn = drawOne(game.player, game.rng);
  game.discardedThisRound = true;
  game.selected = Math.min(game.selected, Math.max(0, game.player.hand.length - 1));
  game.log = drawn
    ? `You set ${card.name} aside and draw ${drawn.name}.`
    : `You set ${card.name} aside, but no cards remain to draw.`;
  sfx.discard();
  render();
}

// ---------- Input wiring ----------
document.getElementById('btn-start').addEventListener('click', () => { unlockAudio(); startGame(baseSeed); });
document.getElementById('btn-restart').addEventListener('click', () => { unlockAudio(); startGame(baseSeed + game.round); });
document.getElementById('btn-play').addEventListener('click', playSelected);
document.getElementById('btn-discard').addEventListener('click', discardSelected);
document.getElementById('btn-moonburst').addEventListener('click', useMoonburst);

window.addEventListener('keydown', (event) => {
  const titleVisible = !document.getElementById('screen-title').classList.contains('hidden');
  const endVisible = !document.getElementById('screen-end').classList.contains('hidden');
  if (event.key === ' ') event.preventDefault();
  if (titleVisible) {
    if (event.key === 'Enter' || event.key === ' ') { unlockAudio(); startGame(baseSeed); }
    return;
  }
  if (endVisible) {
    if (event.key.toLowerCase() === 'r' || event.key === 'Enter') { unlockAudio(); startGame(baseSeed + game.round); }
    return;
  }
  if (event.key >= '1' && event.key <= '7') selectCard(Number(event.key) - 1);
  else if (event.key === 'Enter') playSelected();
  else if (event.key === ' ') useMoonburst();
  else if (event.key.toLowerCase() === 'd') discardSelected();
  else if (event.key.toLowerCase() === 'r') startGame(baseSeed + game.round);
});

// ---------- Screenshot modes: deterministic staged states for the dossier shots ----------
function cardById(id) {
  return CARD_POOL.find((c) => c.id === id);
}

function stageBattleShot(withBurst) {
  game = createGame(7);
  game.phase = 'choosing';
  game.round = 3;
  game.energy = 3;
  game.score = 14;
  game.combo = MOONBURST_COMBO;
  game.player.hp = 22;
  game.player.shield = 3;
  game.player.lastElement = 'fire';
  game.ai.hp = 18;
  game.ai.burnNext = 2;
  game.player.hand = ['ember-fox', 'moss-owl', 'moon-rabbit', 'mist-frog', 'crescent-cat'].map(cardById);
  game.player.deck = game.player.deck.slice(0, 14);
  game.player.discard = [cardById('cinder-cat'), cardById('bamboo-rabbit')];
  game.ai.hand = ['pond-kappa', 'night-owl', 'grove-tanuki', 'paper-lantern', 'lantern-oni'].map(cardById);
  game.ai.deck = game.ai.deck.slice(0, 15);
  game.revealed = { player: cardById('blaze-tengu'), ai: cardById('grove-tanuki') };
  game.selected = 4;
  game.log = 'Blaze Tengu deals 5 damage (element advantage +2!). Combo x3 — Moonburst ready!';
  showScreen('battle');
  setTell('The Trickster is eyeing your Fire chain — it holds a card that beats Fire…');
  render();
  if (withBurst) setMoonburstOverlay(true);
}

function stageEndShot(won) {
  game = createGame(7);
  game.winner = won ? 'player' : 'ai';
  game.phase = 'over';
  game.round = won ? 7 : 6;
  game.score = won ? 38 : 21;
  game.moonbursts = won ? 2 : 1;
  game.player.hp = won ? 11 : 0;
  game.ai.hp = won ? 0 : 9;
  renderEnd(game);
  showScreen('end');
}

const titlePicks = ['ember-fox', 'pond-kappa', 'fern-fox', 'crescent-cat'].map(cardById);
renderTitleCards(titlePicks);

if (shotMode === 'battle') stageBattleShot(false);
else if (shotMode === 'special') stageBattleShot(true);
else if (shotMode === 'victory') stageEndShot(true);
else if (shotMode === 'defeat') stageEndShot(false);
else showScreen('title');
