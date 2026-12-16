// Keep the journal on the latest message when actions wrap, the screen
// rotates or the keyboard resizes the board. Leave older messages in place
// for anyone reading back through them.
const resize = new ResizeObserver(([{ target: log }]) => {
  if (log.dataset.follow !== 'off') log.scrollTop = log.scrollHeight;
});

// Each new phase mounts a fresh board, so voting never starts with it hidden.
export function mountChat(L) {
  const log = document.getElementById('log');
  const game = log.closest('.game');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'chat-toggle';
  toggle.setAttribute('aria-controls', 'log');
  game.querySelector('.loghead').append(toggle);

  function expand(open) {
    game.classList.toggle('chat-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.title = open ? L('Show players', 'Покажи играчите') : L('Expand chat', 'Разгъни чата');
    toggle.setAttribute('aria-label', toggle.title);
    const arrows = open ? 'M21 9h-6V3M15 9l6-6M3 15h6v6M9 15l-6 6' : 'M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7';
    toggle.innerHTML =
      '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' + arrows + '"/></svg>';
  }
  expand(false);
  toggle.addEventListener('click', () => {
    expand(toggle.getAttribute('aria-expanded') !== 'true');
    toggle.focus({ preventScroll: true });
  });
  game.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && game.classList.contains('chat-open')) {
      expand(false);
      toggle.focus();
    }
  });
  const latest = document.createElement('button');
  latest.type = 'button';
  latest.hidden = true;
  latest.className = 'latest';
  latest.textContent = L('↓ Latest', '↓ Последни');
  log.after(latest);
  latest.addEventListener('click', () => {
    log.scrollTop = log.scrollHeight;
    log.focus({ preventScroll: true });
  });
  log.addEventListener('scroll', () => {
    log.dataset.follow = log.scrollHeight - log.clientHeight - log.scrollTop < 45 ? 'on' : 'off';
    latest.hidden = log.dataset.follow === 'on';
  });
  resize.disconnect();
  resize.observe(log);
}
