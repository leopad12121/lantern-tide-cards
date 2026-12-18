// Lantern Tide — staged scenes for screenshots (?shot=start|play|win|loss).
// Each builds a real logic state and hands it to the normal renderer, so the
// screenshots are honest renders of the game, just at a chosen moment.

import { createGame, startGame } from './logic.js';

export function stagedState(kind, seed = 7) {
  const state = createGame(seed);
  if (kind === 'start') return state; // title screen over a fresh duel

  startGame(state);
  if (kind === 'play') {
    state.turn = 5;
    state.ferryman.hp = 57;
    state.ferryman.shield = 4;
    state.intent = { kind: 'heavy', label: 'Pole Sweep', amount: 19 };
    state.charged = true;
    state.player.hp = 19;
    state.player.block = 6;
    state.player.oil = 3;
    state.hand = ['roots', 'flare', 'guard', 'spark', 'song'];
    state.deck = state.deck.slice(0, 9);
    state.discard = ['cinder', 'mist', 'spark', 'guard'];
    state.exhausted = ['wick'];
    state.playedSuits = [];
    state.log = [
      'Ferryman jabbed for 4 (3 blocked).',
      'You played River Guard.',
      'Ferryman raised 8 shield.',
      'You played Spark Dart.',
    ];
    state.stats = { cardsPlayed: 11, combos: 3, damageDealt: 39, damageTaken: 11 };
    return state;
  }
  if (kind === 'win') {
    state.turn = 11;
    state.phase = 'win';
    state.ferryman.hp = 0;
    state.player.hp = 9;
    state.player.block = 4;
    state.hand = ['guard', 'cinder', 'tonic'];
    state.deck = state.deck.slice(0, 4);
    state.discard = ['spark', 'guard', 'mist', 'flare', 'undertow'];
    state.exhausted = ['wick', 'tonic', 'song'];
    state.log = ['You played Lantern Flare.', 'The Ferryman’s lantern gutters out.'];
    state.stats = { cardsPlayed: 34, combos: 9, damageDealt: 96, damageTaken: 31 };
    return state;
  }
  if (kind === 'loss') {
    state.turn = 9;
    state.phase = 'loss';
    state.player.hp = 0;
    state.ferryman.hp = 23;
    state.hand = ['spark', 'mist', 'song', 'cinder'];
    state.deck = state.deck.slice(0, 6);
    state.discard = ['guard', 'spark', 'cinder', 'undertow'];
    state.exhausted = ['wick', 'roots'];
    state.log = ['Ferryman swept for 13.', 'Your lantern sinks beneath the tide.'];
    state.stats = { cardsPlayed: 26, combos: 5, damageDealt: 71, damageTaken: 42 };
    return state;
  }
  return state;
}
