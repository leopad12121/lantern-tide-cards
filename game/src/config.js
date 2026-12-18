// Lantern Tide — card catalogue, suits and tuning constants.
// Three suits, each with its own colour AND shape so they read at a glance:
//   Flame  (orange triangle) — damage; burns through half of any shield
//   Tide   (blue droplet)    — block and card draw
//   Reed   (green leaf)      — healing, oil and snares
// Combos reward the order you play in (see logic.js: comboFor).

export const SUITS = {
  flame: { label: 'Flame', shape: '▲', colour: '#ff8a3d', deep: '#8a2c07', glow: 'rgba(255,138,61,.55)' },
  tide:  { label: 'Tide',  shape: '◆', colour: '#4fc3e8', deep: '#0b4a63', glow: 'rgba(79,195,232,.55)' },
  reed:  { label: 'Reed',  shape: '●', colour: '#8fd45e', deep: '#2e5c14', glow: 'rgba(143,212,94,.55)' },
};

// effect fields: dmg, block, heal, draw, oil (gain), snare (cut enemy's next hit)
export const CARDS = {
  spark:   { name: 'Spark Dart',   suit: 'flame', cost: 1, dmg: 4,  text: 'Deal 4 damage.' },
  flare:   { name: 'Lantern Flare', suit: 'flame', cost: 2, dmg: 8, text: 'Deal 8 damage.' },
  cinder:  { name: 'Cinder Fan',   suit: 'flame', cost: 0, dmg: 2,  text: 'Deal 2 damage.' },
  pyre:    { name: 'Pyre Bloom',   suit: 'flame', cost: 2, dmg: 6, draw: 1, text: 'Deal 6 damage. Draw 1.' },
  guard:   { name: 'River Guard',  suit: 'tide',  cost: 1, block: 6, text: 'Gain 6 block.' },
  undertow:{ name: 'Undertow',     suit: 'tide',  cost: 1, block: 3, draw: 1, text: 'Gain 3 block. Draw 1.' },
  mist:    { name: 'Mist Veil',    suit: 'tide',  cost: 0, block: 3, text: 'Gain 3 block.' },
  current: { name: 'Deep Current', suit: 'tide',  cost: 2, block: 10, text: 'Gain 10 block.' },
  wick:    { name: 'Green Wick',   suit: 'reed',  cost: 0, oil: 1, exhaust: true, text: 'Gain 1 oil this turn. Exhaust.' },
  tonic:   { name: 'Marsh Tonic',  suit: 'reed',  cost: 1, heal: 4, exhaust: true, text: 'Restore 4 lantern-light. Exhaust.' },
  song:    { name: 'Reed Song',    suit: 'reed',  cost: 1, draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.' },
  roots:   { name: 'Silt Roots',   suit: 'reed',  cost: 1, heal: 2, snare: 3, exhaust: true, text: 'Restore 2. His next hit −3. Exhaust.' },
  moon:    { name: 'Moon Lantern', suit: 'reed',  cost: 2, heal: 4, block: 5, exhaust: true, text: 'Restore 4. Gain 5 block. Exhaust.' },
};

// The player's starting deck: 20 cards, a little of every suit so combos are
// available from the first hand but never guaranteed.
export const DECK = [
  'spark', 'spark', 'spark', 'flare', 'flare', 'cinder', 'cinder', 'pyre',
  'guard', 'guard', 'guard', 'undertow', 'undertow', 'mist', 'current',
  'wick', 'tonic', 'song', 'roots', 'moon',
];

export const TUNING = {
  playerHp: 26,
  ferrymanHp: 92,
  handSize: 5,
  oilPerTurn: 3,
  maxHand: 8,
  // Ferryman intent strengths (see chooseIntent in logic.js)
  jab: 11,        // quick pole-jab
  heavy: 17,     // charged sweep — always telegraphed a turn ahead
  shieldGain: 8, // raises a reed shield; Flame burns through half of it
  mend: 6,       // re-lights his lantern, at most twice per duel
  snuffBlock: 6, // douses part of your block and singes you
  snuffDmg: 3,
};

export const COMBO_TEXT = {
  fedFlame: 'Fed Flame! Reed before Flame: +3 damage',
  steamVeil: 'Steam Veil! Flame before Tide: +4 block, draw 1',
  rootedCurrent: 'Rooted Current! Tide before Reed: +3 healing',
  resonance: 'Suit Resonance! Third card of one suit this turn',
};
