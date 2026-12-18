// Lantern Tide — pure duel rules. No DOM in here: the browser renderer and
// the Node balance autopilot both drive this same module, so what is tested
// is exactly what ships.
//
// A turn: you have 3 oil and a hand of 5. Play cards in any order — the
// ORDER matters, because suits feed each other:
//   Reed  -> Flame  "Fed Flame"      +4 damage
//   Flame -> Tide   "Steam Veil"     +5 block and draw 1
//   Tide  -> Reed   "Rooted Current" +4 healing
//   three of one suit in a turn      "Suit Resonance" (bonus by suit)
// The Ferryman's next move is always face-up (his intent card), so every
// hand is a readable decision: block the sweep, burn through his shield
// (Flame ignores half of it), snare him, or race him.

import { CARDS, DECK, TUNING } from './config.js';

function rand(state) {
  state.rngState = (state.rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(state.rngState ^ (state.rngState >>> 15), 1 | state.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function shuffled(state, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(state) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function createGame(seed = 1) {
  const state = {
    seed,
    rngState: (seed * 2654435761) | 0,
    phase: 'title', // title | play | win | loss
    turn: 1,
    player: { hp: TUNING.playerHp, maxHp: TUNING.playerHp, block: 0, oil: TUNING.oilPerTurn },
    ferryman: { hp: TUNING.ferrymanHp, maxHp: TUNING.ferrymanHp, shield: 0, mendsLeft: 2, snare: 0 },
    deck: [],
    hand: [],
    discard: [],
    exhausted: [],
    playedSuits: [],   // suits played this turn, in order — drives combos
    intent: null,      // Ferryman's telegraphed next move
    charged: false,    // he spent last turn winding up a heavy sweep
    log: [],
    stats: { cardsPlayed: 0, combos: 0, damageDealt: 0, damageTaken: 0 },
  };
  state.deck = shuffled(state, DECK);
  drawCards(state, TUNING.handSize);
  state.intent = chooseIntent(state);
  return state;
}

export function startGame(state) {
  if (state.phase === 'title') state.phase = 'play';
  return state;
}

export function drawCards(state, count) {
  for (let n = 0; n < count; n++) {
    if (state.hand.length >= TUNING.maxHand) return;
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffled(state, state.discard);
      state.discard = [];
    }
    state.hand.push(state.deck.pop());
  }
}

// The Ferryman is readable on purpose: a heavy sweep is always preceded by
// a visible "charging" turn, he mends only when hurt and only twice, and he
// raises his shield when you have been hitting him hard.
export function chooseIntent(state) {
  const f = state.ferryman;
  // The river rises: from turn 5 the Ferryman hits harder every turn, so
  // stalling behind block and healing eventually loses. Race him or fall.
  const rising = Math.max(0, state.turn - 4) * 2;
  if (state.charged) return { kind: 'heavy', label: 'Pole Sweep', amount: TUNING.heavy + rising };
  const roll = rand(state);
  if (f.hp <= f.maxHp * 0.4 && f.mendsLeft > 0 && roll < 0.35) {
    return { kind: 'mend', label: 'Re-light Lantern', amount: TUNING.mend };
  }
  if (state.player.block >= 8 && roll < 0.6) {
    return { kind: 'snuff', label: 'Snuff the Wick', amount: TUNING.snuffDmg };
  }
  if (roll < 0.22) return { kind: 'charge', label: 'Winding Up…', amount: TUNING.heavy + rising + 1 };
  if (roll < 0.37) return { kind: 'shield', label: 'Reed Shield', amount: TUNING.shieldGain };
  return { kind: 'jab', label: 'Pole Jab', amount: TUNING.jab + rising };
}

export function intentText(intent) {
  switch (intent.kind) {
    case 'jab': return `will jab for ${intent.amount} (⅓ pierces block)`;
    case 'heavy': return `will sweep for ${intent.amount}!`;
    case 'charge': return `is winding up — ${intent.amount} next turn`;
    case 'shield': return `will raise ${intent.amount} shield`;
    case 'mend': return `will restore ${intent.amount} light`;
    case 'snuff': return `will douse ${TUNING.snuffBlock} block, singe ${intent.amount}`;
    default: return '';
  }
}

// Which combo (if any) firing this card right now would trigger.
export function comboFor(state, cardId) {
  const suit = CARDS[cardId].suit;
  const played = state.playedSuits;
  const sameSuit = played.filter((s) => s === suit).length;
  if (sameSuit === 2) return 'resonance';
  const last = played[played.length - 1];
  if (last === 'reed' && suit === 'flame') return 'fedFlame';
  if (last === 'flame' && suit === 'tide') return 'steamVeil';
  if (last === 'tide' && suit === 'reed') return 'rootedCurrent';
  return null;
}

export function canPlay(state, index) {
  return state.phase === 'play'
    && index >= 0 && index < state.hand.length
    && CARDS[state.hand[index]].cost <= state.player.oil;
}

// Play hand[index]. Returns a list of event objects the renderer animates:
// {type:'damage'|'block'|'heal'|'combo'|'draw'|'oil'|'snare', amount, combo?}
export function playCard(state, index) {
  if (!canPlay(state, index)) return [];
  const [cardId] = state.hand.splice(index, 1);
  const card = CARDS[cardId];
  const events = [];
  state.player.oil -= card.cost;
  state.stats.cardsPlayed += 1;

  const combo = comboFor(state, cardId);
  let dmg = card.dmg || 0;
  let block = card.block || 0;
  let heal = card.heal || 0;
  let draw = card.draw || 0;
  if (combo === 'fedFlame') dmg += 3;
  if (combo === 'steamVeil') { block += 4; draw += 1; }
  if (combo === 'rootedCurrent') heal += 3;
  if (combo === 'resonance') {
    if (card.suit === 'flame') dmg += 4;
    if (card.suit === 'tide') block += 5;
    if (card.suit === 'reed') heal += 4;
  }
  if (combo) {
    state.stats.combos += 1;
    events.push({ type: 'combo', combo, cardId });
  }
  state.playedSuits.push(card.suit);

  if (dmg > 0) {
    // Flame burns through half of the Ferryman's reed shield.
    const shieldSoak = Math.min(state.ferryman.shield, Math.floor(dmg / 2));
    state.ferryman.shield -= shieldSoak;
    const through = dmg - shieldSoak;
    state.ferryman.hp -= through;
    state.stats.damageDealt += through;
    events.push({ type: 'damage', amount: through, soaked: shieldSoak, cardId });
  }
  if (block > 0) {
    state.player.block += block;
    events.push({ type: 'block', amount: block, cardId });
  }
  if (heal > 0) {
    const real = Math.min(heal, state.player.maxHp - state.player.hp);
    state.player.hp += real;
    events.push({ type: 'heal', amount: real, cardId });
  }
  if (card.oil) {
    state.player.oil += card.oil;
    events.push({ type: 'oil', amount: card.oil, cardId });
  }
  if (card.snare) {
    state.ferryman.snare += card.snare;
    events.push({ type: 'snare', amount: card.snare, cardId });
  }
  if (draw > 0) {
    const before = state.hand.length;
    drawCards(state, draw);
    events.push({ type: 'draw', amount: state.hand.length - before, cardId });
  }
  if (card.exhaust) state.exhausted.push(cardId); else state.discard.push(cardId);
  state.log.unshift(`You played ${card.name}.`);
  if (state.ferryman.hp <= 0) {
    state.ferryman.hp = 0;
    state.phase = 'win';
    events.push({ type: 'win' });
  }
  return events;
}

// End the player's turn: the Ferryman acts on his telegraphed intent, then a
// fresh hand is dealt and a new intent is shown.
export function endTurn(state) {
  if (state.phase !== 'play') return [];
  const events = [];
  const intent = state.intent;
  const f = state.ferryman;

  state.discard.push(...state.hand);
  state.hand = [];

  if (intent.kind === 'jab' || intent.kind === 'heavy') {
    const raw = Math.max(0, intent.amount - f.snare);
    // A jab slips past half your block; only the sweep can be fully walled.
    const pierce = intent.kind === 'jab' ? Math.floor(raw / 3) : 0;
    const blocked = Math.min(state.player.block, raw - pierce);
    state.player.block -= blocked;
    const through = raw - blocked;
    state.player.hp -= through;
    state.stats.damageTaken += through;
    events.push({ type: 'enemyHit', amount: through, blocked, heavy: intent.kind === 'heavy' });
    state.log.unshift(`Ferryman ${intent.kind === 'heavy' ? 'swept' : 'jabbed'} for ${through}${blocked ? ` (${blocked} blocked)` : ''}.`);
    state.charged = false;
  } else if (intent.kind === 'charge') {
    state.charged = true;
    events.push({ type: 'enemyCharge' });
    state.log.unshift('The Ferryman winds up his pole…');
  } else if (intent.kind === 'shield') {
    f.shield += intent.amount;
    events.push({ type: 'enemyShield', amount: intent.amount });
    state.log.unshift(`Ferryman raised ${intent.amount} shield.`);
  } else if (intent.kind === 'mend') {
    const real = Math.min(intent.amount, f.maxHp - f.hp);
    f.hp += real;
    f.mendsLeft -= 1;
    events.push({ type: 'enemyMend', amount: real });
    state.log.unshift(`Ferryman re-lit his lantern (+${real}).`);
  } else if (intent.kind === 'snuff') {
    const doused = Math.min(state.player.block, TUNING.snuffBlock);
    state.player.block -= doused;
    state.player.hp -= intent.amount;
    state.stats.damageTaken += intent.amount;
    events.push({ type: 'enemySnuff', amount: intent.amount, doused });
    state.log.unshift(`Ferryman doused ${doused} block and singed you for ${intent.amount}.`);
  }
  f.snare = 0;
  // Leftover shield and block gutter like candle-ends: half carries over.
  f.shield = Math.floor(f.shield / 2);
  state.player.block = Math.floor(state.player.block / 2);

  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.phase = 'loss';
    events.push({ type: 'loss' });
    return events;
  }
  state.turn += 1;
  state.player.oil = TUNING.oilPerTurn;
  state.playedSuits = [];
  drawCards(state, TUNING.handSize);
  state.intent = chooseIntent(state);
  events.push({ type: 'newTurn', turn: state.turn });
  return events;
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}
