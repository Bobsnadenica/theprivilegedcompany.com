import { emblem } from './motion.mjs?v=8';
import { clean } from './copy.mjs?v=8';

export function powers(s, text, btn, selected) {
  const { L } = text,
    me = s.players[s.id];
  if (!me.alive || s.settling || s.winner) return '';
  const power = (key, label) => btn(key, emblem(me.role) + ' ' + label, 'power-btn');
  if (s.phase === 'night') {
    if (me.role === 'witch' && s.round > 1 && s.poison) return power('poison', L('Poison', 'Отрова'));
    return '';
  }
  if (me.role === 'shadow' && !s.spent) return power('eclipse', L('Eclipse', 'Затъмнение'));
  if (me.role === 'gunner' && s.bullets && !s.fired && (s.phase === 'vote' || s.round > 1))
    return power('shoot', L('Shoot', 'Изстрел') + ' · ' + s.bullets);
  if (me.role === 'bell' && !me.mandate && selected === null)
    return power('reveal', L('Double vote', 'Двоен вот'));
  if (me.role === 'flower' && !s.spent)
    return power('pardon', L('Save', 'Спаси') + (s.pardon === null ? '' : ' #' + (s.pardon + 1)));
  if (
    me.role === 'detective' &&
    s.phase === 'day' &&
    !s.reported &&
    !me.revealed &&
    selected === null &&
    s.info.some((e) => e.type === 'comparison')
  )
    return power('pair', L('Share pair', 'Сравнение'));
  return '';
}

// Keep voting and selecting a target for a power separate. Never spend a power on a stray tap.
export function choosePower(key, s, text, dialog, send) {
  const { L } = text;
  if (key === 'pair') {
    const { target, other, same } = s.info.findLast((e) => e.type === 'comparison');
    dialog(
      L('Share your comparison?', 'Споделяш ли сравнението?'),
      '<p>' +
        clean(text.line({ type: 'compare', target, other, same }, s.players)) +
        '</p>' +
        confirmButton(L('Tell the village', 'Сподели със селото')),
    );
    confirm(() => send('compare', { target, other, same }));
    return;
  }
  if (key === 'eclipse') {
    dialog(
      L('Call an eclipse?', 'Предизвикай затъмнение?'),
      '<p>' + text.book.shadow[1] + '</p>' + confirmButton(L('Hide the vote', 'Скрий гласовете')),
    );
    confirm(() => send(key));
    return;
  }
  const title = {
    pardon: L('Save from the vote', 'Спаси от вота'),
    shoot: L('Choose a target', 'Избери мишена'),
    poison: L('Choose whom to poison', 'Кого ще отровиш?'),
  }[key];
  const choices = s.players.filter((p) => p.alive && (p.id !== s.id || key === 'pardon'));
  const name = (p) => '#' + (p.id + 1) + ' ' + clean(p.id === s.id ? L('You', 'Ти') : p.name);
  dialog(
    title,
    (key === 'pardon'
      ? '<p>' + L('Tap the same player again to cancel.', 'За отказ докосни отново същия играч.') + '</p>'
      : '') +
      '<div class="power-list">' +
      choices
        .map(
          (p) => '<button type="button" aria-pressed="' + (s.pardon === p.id) + '">' + name(p) + '</button>',
        )
        .join('') +
      '</div>',
  );
  document.querySelectorAll('.power-list button').forEach(
    (el, i) =>
      (el.onclick = () => {
        const p = choices[i],
          target = p.id;
        if (key === 'pardon') return send(key, { target });
        dialog(
          (key === 'shoot' ? L('Shoot ', 'Да стреляш по ') : L('Poison ', 'Да отровиш ')) + name(p) + '?',
          '<p>' +
            L('This immediately eliminates the player.', 'Играчът ще отпадне веднага.') +
            ' ' +
            (key === 'shoot' ? L('Everyone will see your role.', 'Всички ще видят ролята ти.') : '') +
            '</p>' +
            confirmButton(L('Confirm', 'Потвърди')) +
            '<button type="button" class="link full" data-do="close">' +
            L('Cancel', 'Отказ') +
            '</button>',
        );
        confirm(() => send(key, { target }));
      }),
  );
}
function confirmButton(label) {
  return '<button type="button" id="confirm-power" class="primary full">' + label + '</button>';
}
function confirm(send) {
  document.getElementById('confirm-power').onclick = send;
}
