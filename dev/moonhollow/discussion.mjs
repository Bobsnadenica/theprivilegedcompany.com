import { clean } from './copy.mjs?v=8';
import { avatar } from './art.mjs?v=8';
import { emblem } from './motion.mjs?v=8';
import { activeTeams, roles } from './game.mjs?v=8';

// Only a personal village check can prefill the form. Never suggest disclosing a pack read.
export function recentCheck(s) {
  if (!['oracle', 'aura'].includes(s.players[s.id].role)) return null;
  const clue = s.info.at(-1);
  if (!clue || clue.pack || clue.round !== s.round || !['read', 'aura'].includes(clue.type)) return null;
  const target = s.players[clue.target];
  if (!target?.alive || target.revealed) return null;
  return {
    target: target.id,
    result: clue.role || { good: 'village', evil: 'pack', unknown: 'unknown' }[clue.aura],
  };
}

export function composeCheck(s, selected, text, dialog, send) {
  const { L, teams, role } = text;
  const me = s.players[s.id];
  const choices = s.players.filter((p) => p.alive && !p.revealed && p !== me);
  if (!choices.length || s.reported || s.phase !== 'day' || !me.alive) return;
  const check = recentCheck(s);
  const roster = roles.filter((r) => s.roster.includes(r));
  const results = activeTeams(roster);
  if (roster.includes('aura')) results.push('unknown');
  const option = (value, label) => `<option value="${clean(value)}">${clean(label)}</option>`;
  const claimable = me.revealed ? [] : s.declared ? roster.filter((r) => r === s.myClaim) : roster;
  const field = (key, label, options) => `<label>${label}
    <span class="statement-field"><span aria-hidden="true"></span>
      <select name="${key}" ${key === 'claim' ? '' : 'required'}>${options}</select>
    </span></label>`;
  dialog(
    L('Share a check', 'Сподели проверка'),
    `
    <form id="statement">
    <p>${L('One check per day. You can bluff. Only the message below goes to the village.', 'По една проверка на ден. Можеш да блъфираш. Селото ще види само съобщението долу.')}</p>
    ${field('claim', L('My claim', 'Заявявам роля'), option('', L('Leave out my role', 'Без моята роля')) + claimable.map((r) => option(r, role(r))).join(''))}
    ${field('subject', L('I checked', 'Проверих'), option('', L('Choose a player', 'Избери играч')) + choices.map((p) => option(p.id, '#' + (p.id + 1) + ' ' + p.name)).join(''))}
    ${field(
      'result',
      L('What I found', 'Резултат'),
      option('', L('Choose a team or role', 'Избери отбор или роля')) +
        `<optgroup label="${L('Team or aura', 'Отбор или аура')}">${results.map((t) => option(t, teams[t])).join('')}</optgroup>
       <optgroup label="${L('Exact role', 'Точна роля')}">${roster.map((r) => option(r, role(r))).join('')}</optgroup>`,
    )}
    <div class="statement-sample"><strong>${L('Village chat', 'Чат на селото')}</strong>
    ${check ? `<button type="button" class="link">${L('Use my check', 'Моята проверка')} #${check.target + 1}</button>` : ''}
    <output aria-live="polite"></output></div>
    <button class="primary" type="submit">${L('Send to village', 'Изпрати до селото')}</button>
    </form>`,
  );
  const form = document.getElementById('statement');
  const { claim, subject, result } = form.elements;
  const preview = form.querySelector('output');
  const submit = form.querySelector('[type=submit]');
  const icon = (field, html) => {
    field.previousElementSibling.innerHTML = html || '·';
  };
  const draft = () => ({
    target: Number(subject.value),
    ...(claim.value && { role: claim.value }),
    ...(roster.includes(result.value) ? { finding: result.value } : { side: result.value }),
  });
  function render() {
    icon(claim, claim.value && emblem(claim.value));
    icon(subject, subject.value && avatar(s.players[subject.value]));
    icon(
      result,
      result.value &&
        emblem(
          { village: 'twin', pack: 'wolf', solo: 'fool', unknown: 'aura' }[result.value] || result.value,
        ),
    );
    submit.disabled = !subject.value || !result.value;
    preview.textContent = submit.disabled
      ? L(
          'Pick a player and a result to preview your message.',
          'Избери играч и резултат за преглед на съобщението.',
        )
      : text.line({ type: 'report', claim: claim.value, ...draft() }, s.players);
  }
  function useCheck() {
    subject.value = String(check.target);
    result.value = check.result;
    claim.value = claimable.includes(me.role) ? me.role : '';
    render();
  }
  form.addEventListener('change', render);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!submit.disabled) send(draft());
  });
  if (check) form.querySelector('.link').addEventListener('click', useCheck);
  if (check && (selected === null || selected === check.target)) useCheck();
  else {
    subject.value = selected === null ? '' : String(selected);
    claim.value = claimable.includes(s.myClaim) ? s.myClaim : '';
    render();
  }
}
