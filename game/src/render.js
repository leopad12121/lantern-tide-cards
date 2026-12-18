// Lantern Tide — rendering: the animated river canvas behind the table and
// the DOM cards/panels in front of it. Pure presentation; all rules live in
// logic.js and all input wiring in input.js / main.js.

import { CARDS, SUITS, COMBO_TEXT } from './config.js';
import { comboFor, intentText } from './logic.js';

const $ = (id) => document.getElementById(id);
let bannerTimer = 0;

export function showBanner(text) {
  const el = $('combo-banner');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 1900);
}

export function floater(text, x, y, kind = '') {
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function shakePanel(id) {
  const el = $(id);
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
}

function hpBar(fillId, textId, hp, maxHp, label) {
  $(fillId).style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
  $(textId).textContent = `${label} ${hp} / ${maxHp}`;
}

function intentHtml(intent) {
  const danger = intent.kind === 'heavy' || intent.kind === 'charge';
  const amount = intent.kind === 'charge'
    ? `<span class="intent-amount">⚠ ${intent.amount} next turn</span>`
    : `<span class="intent-amount">${intent.amount}</span>`;
  return `<div class="intent-name${danger ? ' danger' : ''}">${intent.label}</div>
          <div class="intent-desc">The Ferryman ${intentText(intent)}</div>${amount}`;
}

function cardHtml(cardId, index, state, selected) {
  const card = CARDS[cardId];
  const suit = SUITS[card.suit];
  const affordable = card.cost <= state.player.oil && state.phase === 'play';
  const combo = state.phase === 'play' ? comboFor(state, cardId) : null;
  const fan = (index - (state.hand.length - 1) / 2) * 3.2;
  const lift = Math.abs(index - (state.hand.length - 1) / 2) * 7;
  return `<article class="card${affordable ? '' : ' unaffordable'}${combo ? ' combo-ready' : ''}${index === selected ? ' selected' : ''}"
      data-index="${index}" role="button" tabindex="-1"
      title="${combo ? COMBO_TEXT[combo] : card.text}"
      style="--suit:${suit.colour};--suit-deep:${suit.deep};--suit-glow:${suit.glow};
             transform: rotate(${fan}deg) translateY(${lift}px); animation-delay:${index * 70}ms">
    <div class="cost">${card.cost}</div>
    <div class="suit-mark">${suit.shape}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-art"></div>
    <div class="card-text">${card.text}</div>
    <div class="card-suit">${suit.shape} ${suit.label}</div>
    <div class="card-key">${index + 1}</div>
  </article>`;
}

// Full table render from a logic state. `selected` is the keyboard cursor.
export function render(state, selected = -1) {
  hpBar('ferryman-hp-fill', 'ferryman-hp-text', state.ferryman.hp, state.ferryman.maxHp, '♥');
  hpBar('player-hp-fill', 'player-hp-text', state.player.hp, state.player.maxHp, '♥');
  $('ferryman-shield').textContent = state.ferryman.shield > 0 ? `⛨ shield ${state.ferryman.shield}` : '';
  $('ferryman-note').textContent = state.ferryman.snare > 0
    ? `Snared by silt roots: next hit −${state.ferryman.snare}.`
    : (state.charged ? 'His pole is raised high…' : 'He poles the black river, watching your lantern.');
  $('intent-card').innerHTML = (state.phase === 'win' || state.phase === 'loss')
    ? '<div class="intent-name">The duel is over</div><div class="intent-desc">The river keeps what it is owed.</div>'
    : intentHtml(state.intent);

  const backs = Array.from({ length: 5 }, (_, i) =>
    `<div class="card-back" style="transform: rotate(${(i - 2) * 5}deg) translateY(${Math.abs(i - 2) * 5}px)"></div>`).join('');
  $('opponent-hand').innerHTML = backs;

  $('turn-chip').textContent = state.phase === 'play' ? `— Turn ${state.turn} · the river rises —` : '';
  $('log').innerHTML = state.log.slice(0, 5).map((line) => `<li>${line}</li>`).join('');

  const blockText = state.player.block > 0 ? `⛨ Block ${state.player.block} · ` : '';
  $('player-status').textContent = `${blockText}Lantern-light is your life. Block halves each turn.`;
  $('oil-row').innerHTML = 'Oil ' + Array.from({ length: Math.max(3, state.player.oil) }, (_, i) =>
    `<span class="${i < state.player.oil ? '' : 'spent'}">●</span>`).join('');

  $('hand').innerHTML = state.hand.map((id, i) => cardHtml(id, i, state, selected)).join('');
  $('piles').innerHTML = `Deck ${state.deck.length} · Discard ${state.discard.length} · Spent ${state.exhausted.length}`;
  $('end-turn').disabled = state.phase !== 'play';
}

// ---- the river: moon, drifting lanterns, reeds, win burst ----------------
const lanterns = Array.from({ length: 17 }, (_, i) => ({
  x: (i * 173) % 1280, y: 392 + ((i * 97) % 230), r: 2.4 + (i % 3),
  speed: 0.12 + (i % 5) * 0.05, phase: i * 1.7,
}));
let burst = [];
export function lanternBurst() {
  burst = Array.from({ length: 64 }, (_, i) => ({
    x: 640, y: 380, vx: Math.cos(i) * (1 + (i % 7) * 0.55),
    vy: Math.sin(i * 2.3) * 2.6 - 1.6, life: 90 + (i % 40),
    hue: 32 + (i % 5) * 9,
  }));
}

export function drawRiver(ctx, time, state) {
  const W = 1280, H = 800;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1626'); sky.addColorStop(0.45, '#0e2438');
  sky.addColorStop(0.72, '#0a1c2e'); sky.addColorStop(1, '#050d18');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // moon + halo
  const moon = ctx.createRadialGradient(862, 96, 8, 862, 96, 130);
  moon.addColorStop(0, 'rgba(255,240,200,.95)'); moon.addColorStop(0.18, 'rgba(255,230,180,.5)');
  moon.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = moon; ctx.fillRect(712, 0, 300, 250);
  ctx.fillStyle = '#f7ead0'; ctx.beginPath(); ctx.arc(862, 96, 30, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,170,140,.5)';
  ctx.beginPath(); ctx.arc(850, 86, 6, 0, 7); ctx.arc(874, 108, 4.5, 0, 7); ctx.fill();

  // far bank + pagoda silhouette
  ctx.fillStyle = '#071120';
  ctx.beginPath(); ctx.moveTo(0, 318);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 300 + Math.sin(x * 0.008) * 16);
  ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.fill();
  ctx.fillStyle = '#050d18';
  ctx.fillRect(150, 218, 54, 86); ctx.fillRect(162, 186, 30, 34);
  ctx.beginPath(); ctx.moveTo(132, 222); ctx.lineTo(177, 196); ctx.lineTo(222, 222); ctx.fill();
  ctx.beginPath(); ctx.moveTo(146, 190); ctx.lineTo(177, 168); ctx.lineTo(208, 190); ctx.fill();
  ctx.fillStyle = 'rgba(255,184,77,.9)';
  ctx.fillRect(168, 238, 9, 12); ctx.fillRect(188, 262, 8, 10); ctx.fillRect(172, 196, 7, 9);

  // water shimmer
  for (let i = 0; i < 46; i++) {
    const y = 372 + i * 9.4;
    const wob = Math.sin(time * 0.0011 + i * 1.35) * 26;
    ctx.strokeStyle = `rgba(120,190,225,${0.05 + (i % 4) * 0.022})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60 + ((i * 211) % 900) + wob, y);
    ctx.lineTo(190 + ((i * 211) % 900) + wob, y);
    ctx.stroke();
  }
  // moon path on the water
  for (let i = 0; i < 22; i++) {
    const y = 380 + i * 15;
    const spread = 14 + i * 3.4;
    const x = 862 + Math.sin(time * 0.0016 + i * 2.1) * spread * 0.5;
    ctx.strokeStyle = `rgba(255,225,170,${0.34 - i * 0.013})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - spread / 2, y); ctx.lineTo(x + spread / 2, y); ctx.stroke();
  }

  // drifting lanterns
  for (const l of lanterns) {
    l.x += l.speed; if (l.x > W + 20) l.x = -20;
    const bob = Math.sin(time * 0.0012 + l.phase) * 3;
    const glow = ctx.createRadialGradient(l.x, l.y + bob, 1, l.x, l.y + bob, l.r * 4.6);
    glow.addColorStop(0, 'rgba(255,190,90,.95)'); glow.addColorStop(0.35, 'rgba(255,150,60,.4)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(l.x, l.y + bob, l.r * 4.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + bob, l.r, l.r * 1.25, 0, 0, 7); ctx.fill();
  }

  // foreground reeds
  ctx.strokeStyle = 'rgba(6,16,12,.92)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = (i * 79) % W + ((i % 3) - 1) * 12;
    const sway = Math.sin(time * 0.0009 + i) * 7;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 70, x + sway, H - 118 - (i % 5) * 17);
    ctx.stroke();
  }

  // win burst particles
  burst = burst.filter((p) => p.life > 0);
  for (const p of burst) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.035; p.life -= 1;
    ctx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${Math.min(1, p.life / 45)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.1, 0, 7); ctx.fill();
  }
  if (state && state.phase === 'loss') {
    ctx.fillStyle = 'rgba(2,5,10,.45)'; ctx.fillRect(0, 0, W, H);
  }
}
