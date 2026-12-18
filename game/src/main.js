// Lantern Tide — game controller. Owns the current duel state, turns logic
// events into animation/sound, and runs the river-canvas frame loop.

import { CARDS, COMBO_TEXT, SUITS } from './config.js';
import { createGame, startGame, playCard, endTurn, canPlay } from './logic.js';
import { render, drawRiver, showBanner, floater, shakePanel, lanternBurst } from './render.js';
import { attachInput } from './input.js';
import { stagedState } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
let state = shot ? stagedState(shot, seed) : createGame(seed);
let busy = false;

const overlay = document.getElementById('overlay');
const RULES_HTML = Object.values(SUITS).map((suit) => {
  const blurb = suit.label === 'Flame'
    ? 'Damage. Burns through half his shield. Reed → Flame = Fed Flame +3.'
    : suit.label === 'Tide'
      ? 'Block & draw. Flame → Tide = Steam Veil +4 block, draw 1.'
      : 'Heal, oil, snare. Tide → Reed = Rooted Current +3 healing.';
  return `<div class="rule-chip" style="--suit:${suit.colour};--suit-deep:${suit.deep}">
    <b>${suit.shape} ${suit.label}</b><br>${blurb}</div>`;
}).join('');

function showOverlay() {
  const title = document.getElementById('overlay-title');
  const text = document.getElementById('overlay-text');
  const button = document.getElementById('overlay-button');
  const rules = document.getElementById('overlay-rules');
  if (state.phase === 'title') {
    title.textContent = 'Lantern Tide';
    text.innerHTML = 'Cross the black river before your lantern drowns. The Ferryman’s next move is always face-up — ' +
      'block his sweep, burn through his reed shield, and chain your suits: <b>order matters</b>. ' +
      'The river rises from turn 5, so do not stall.';
    rules.innerHTML = RULES_HTML;
    button.textContent = '🏮 Light the Lantern';
    overlay.hidden = false;
  } else if (state.phase === 'win') {
    title.textContent = 'The Far Bank';
    text.innerHTML = `The Ferryman bows and poles you ashore, your lantern still burning.<br>` +
      `Won on turn ${state.turn} · ${state.stats.combos} combos · ${state.player.hp} light to spare.`;
    rules.innerHTML = '';
    button.textContent = 'Cross Again (R)';
    overlay.hidden = false;
  } else if (state.phase === 'loss') {
    title.textContent = 'Beneath the Tide';
    text.innerHTML = `Your lantern sinks, and the Ferryman rows on without you.<br>` +
      `Fell on turn ${state.turn} · he kept ${state.ferryman.hp} light · ${state.stats.combos} combos landed.`;
    rules.innerHTML = '';
    button.textContent = 'Relight & Retry (R)';
    overlay.hidden = false;
  } else {
    overlay.hidden = true;
  }
}

function refresh() {
  render(state, input.selected);
  showOverlay();
}

function announce(events) {
  for (const ev of events) {
    if (ev.type === 'combo') { showBanner(COMBO_TEXT[ev.combo]); sfx.combo(); }
    if (ev.type === 'damage') floater(`−${ev.amount}`, 250, 150, 'hurt');
    if (ev.type === 'block') floater(`⛨ +${ev.amount}`, 120, 560, 'block');
    if (ev.type === 'heal' && ev.amount > 0) floater(`+${ev.amount} ♥`, 130, 520, 'heal');
    if (ev.type === 'enemyHit') {
      floater(ev.amount > 0 ? `−${ev.amount}` : 'Blocked!', 150, 545, ev.amount > 0 ? 'hurt' : 'block');
      if (ev.amount > 0) { shakePanel('player-panel'); sfx.hurt(); } else sfx.block();
    }
    if (ev.type === 'enemySnuff') floater(`−${ev.amount} singed`, 150, 545, 'hurt');
    if (ev.type === 'win') { lanternBurst(); sfx.win(); }
    if (ev.type === 'loss') sfx.loss();
  }
}

function handlePlayCard(index) {
  if (busy || !canPlay(state, index)) return;
  const cardEl = document.querySelector(`.card[data-index="${index}"]`);
  const suit = CARDS[state.hand[index]].suit;
  busy = true;
  sfx.playCard(suit);
  if (cardEl) {
    // The card leaps toward the river's centre, then the rules resolve.
    cardEl.classList.add('flying');
    cardEl.style.transform = 'translateY(-230px) scale(1.12) rotate(-3deg)';
    cardEl.style.opacity = '0.25';
  }
  setTimeout(() => {
    const events = playCard(state, index);
    busy = false;
    refresh();
    announce(events);
  }, 300);
}

function handleEndTurn() {
  if (busy || state.phase !== 'play') return;
  busy = true;
  const events = endTurn(state);
  refresh();
  announce(events);
  if (state.phase === 'play') {
    showBanner(`Turn ${state.turn} — ${state.intent.label}`);
    sfx.deal();
  }
  setTimeout(() => { busy = false; }, 350);
}

function handleStart() {
  if (state.phase === 'title') {
    startGame(state);
    refresh();
    showBanner('The Ferryman waits. Play a card!');
    sfx.deal();
  } else if (state.phase === 'win' || state.phase === 'loss') {
    handleRestart();
  }
}

function handleRestart() {
  state = createGame(Math.floor(Math.random() * 1e9));
  startGame(state);
  input.reset();
  refresh();
  showBanner('A new crossing begins.');
}

const input = attachInput({
  onPlayCard: handlePlayCard,
  onEndTurn: handleEndTurn,
  onRestart: handleRestart,
  onStart: handleStart,
  getState: () => state,
  onSelect: () => render(state, input.selected),
});

// Scale the fixed stage to the window while keeping its shape.
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

const ctx = document.getElementById('river').getContext('2d');
function frame(time) {
  drawRiver(ctx, time, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (shot) {
  document.body.classList.add('no-anim');
  if (state.phase === 'win') lanternBurst();
}
refresh();
// Screenshot harnesses wait for this flag: first paint has happened.
requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = true; }));
window.__game = { get state() { return state; } };
