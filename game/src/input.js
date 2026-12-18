// Lantern Tide — keyboard and mouse input. Translates gestures into the
// callbacks main.js supplies; holds only the keyboard selection cursor.

export function attachInput({ onPlayCard, onEndTurn, onRestart, onStart, getState, onSelect }) {
  let selected = -1; // no keyboard cursor until an arrow key is pressed

  document.getElementById('hand').addEventListener('click', (event) => {
    const card = event.target.closest('.card');
    if (card) onPlayCard(Number(card.dataset.index));
  });
  document.getElementById('end-turn').addEventListener('click', onEndTurn);
  document.getElementById('overlay-button').addEventListener('click', onStart);

  window.addEventListener('keydown', (event) => {
    const state = getState();
    const key = event.key;
    if (key === 'r' || key === 'R') { onRestart(); return; }
    if (state.phase !== 'play') {
      if (key === 'Enter' || key === ' ') { event.preventDefault(); onStart(); }
      return;
    }
    if (key >= '1' && key <= '8') {
      onPlayCard(Number(key) - 1);
    } else if (key === ' ' || key === 'e' || key === 'E') {
      event.preventDefault();
      onEndTurn();
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      const n = state.hand.length;
      if (n > 0) {
        selected = selected < 0 ? 0 : (selected + (key === 'ArrowRight' ? 1 : -1) + n) % n;
        onSelect(selected);
      }
    } else if (key === 'Enter') {
      event.preventDefault();
      onPlayCard(Math.min(Math.max(selected, 0), state.hand.length - 1));
    }
  });

  return {
    get selected() { return selected; },
    reset() { selected = -1; },
  };
}
