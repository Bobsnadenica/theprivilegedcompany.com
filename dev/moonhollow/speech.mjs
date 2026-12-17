import { mentioned } from './talk.mjs?v=8';
// Display only new speech from this player's filtered log. Anonymous spirits have no seat.
export function showSpeech(board, state, last, text) {
  const spoken = new Map(),
    addressed = new Set();
  for (const e of state.logs) {
    if (e.seq <= last || !Number.isInteger(e.by) || e.type === 'hunt') continue;
    const line = text.line(e, state.players);
    if (mentioned(e, state.id)) addressed.add(e.by);
    if (line) spoken.set(e.by, [spoken.get(e.by), line].filter(Boolean).join(' '));
  }
  for (const [id, message] of spoken) {
    const seat = board.children[id];
    if (!seat || !seat.offsetWidth) continue;
    const bubble = seat.querySelector('.talk');
    bubble.textContent = message;
    bubble.classList.toggle('addressed', addressed.has(id));
    bubble.classList.toggle('long', message.length > 78);
    seat.classList.add('speaking');
    place(seat, bubble, board);
    const rect = bubble.getBoundingClientRect();
    for (const other of board.querySelectorAll('.speaking')) {
      if (other === seat) continue;
      const r = other.querySelector('.talk').getBoundingClientRect();
      if (rect.left < r.right && rect.right > r.left && rect.top < r.bottom && rect.bottom > r.top)
        hide(other);
    }
    clearTimeout(seat.speaking);
    seat.speaking = setTimeout(() => hide(seat), Math.min(7800, 2650 + message.length * 43));
  }
}

function hide(seat) {
  clearTimeout(seat.speaking);
  seat.classList.remove('speaking');
  seat.querySelector('.talk').textContent = '';
}

function place(seat, bubble, board) {
  const r = seat.getBoundingClientRect();
  const bounds = board.getBoundingClientRect();
  const middle = r.left + r.width / 2;
  const width = Math.min(bounds.width - 4, bubble.classList.contains('long') ? 340 : 235);
  bubble.style.maxWidth = width + 'px';
  const w = bubble.offsetWidth;
  const x = Math.min(bounds.right - 2 - w, Math.max(bounds.left + 2, middle - w / 2));
  bubble.style.left = x - r.left + 'px';
  bubble.style.setProperty('--tail', middle - x + 'px');
  bubble.style.bottom = r.height - 4 - Math.max(0, bubble.offsetHeight + 6 - r.top) + 'px';
}
window.addEventListener('resize', () => {
  const board = document.getElementById('board');
  if (board?.offsetWidth)
    for (const seat of board.querySelectorAll('.speaking')) place(seat, seat.querySelector('.talk'), board);
});
