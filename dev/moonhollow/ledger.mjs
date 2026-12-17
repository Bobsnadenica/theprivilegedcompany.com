import { clean } from './copy.mjs?v=8';
import { avatar } from './art.mjs?v=8';
import { emblem } from './motion.mjs?v=8';
import { team, voteWeight } from './game.mjs?v=8';

const number = (id) => '#' + (id + 1);
const name = (player) => number(player.id) + ' ' + clean(player.name);
const labels = (L) => ({
  innocent: L('Innocent', 'Невинен'),
  suspect: L('Suspect', 'Заподозрян'),
  note: L('Note', 'Бележка'),
});

// Keep only public statements and final village ballots from the rolling chat.
// A public role by itself never doubles a vote. Freeze the mandate at the count.
function countVotes({ ballots, mayor }, players) {
  const groups = new Map();
  for (const [by, target] of ballots) {
    if (!Number.isInteger(by) || !Number.isInteger(target) || !players[by] || !players[target]) continue;
    const voter = players[by];
    const active = mayor === undefined ? voter.mandate : mayor === by;
    const weight = voteWeight(mayor === by ? 'bell' : voter.role, 'vote', active);
    if (!groups.has(target)) groups.set(target, { target, total: 0, voters: [] });
    const row = groups.get(target);
    row.voters.push({ by, weight });
    row.total += weight;
  }
  return Array.from(groups.values()).sort((a, b) => b.total - a.total);
}

class Notebook {
  constructor() {
    this.reset();
  }

  reset() {
    this.notes = new Map();
    this.claims = new Map();
    this.reports = [];
    this.ballots = [];
    this.view = null;
    this.last = 0;
  }

  record(s) {
    if (s.phase === 'lobby') return this.reset();
    if (this.view && (s.turn < this.view.turn || this.view.id !== s.id)) this.reset();
    for (const [index, e] of s.logs.entries()) {
      if (e.seq <= this.last) continue;
      this.last = e.seq;
      const comparison = e.type === 'compare' && Number.isInteger(e.by);
      const claim = comparison
        ? 'detective'
        : e.type === 'report'
          ? e.claim
          : ['claim', 'repeat', 'noCheck'].includes(e.type) && e.role;
      if (claim) {
        const history = this.claims.get(e.by) || [];
        if (history.at(-1) !== claim) history.push(claim);
        this.claims.set(e.by, history);
      }
      if (comparison) {
        this.reports.push({
          type: e.type,
          by: e.by,
          target: e.target,
          other: e.other,
          same: e.same,
          text: e.text,
        });
      } else if (e.type === 'report') {
        this.reports.push({ by: e.by, target: e.target, side: e.side, finding: e.finding });
      } else if (e.type === 'results') {
        // Results and their outcome arrive together, before the next phase.
        const outcome = s.logs[index + 1];
        this.ballots.unshift({
          round: this.view?.round ?? (s.phase === 'night' ? s.round - 1 : s.round),
          out: outcome?.type === 'out' ? outcome.target : null,
          hidden: !!e.hidden,
          groups: e.hidden ? [] : countVotes(e, s.players),
        });
      }
    }
    this.view = s;
  }

  mark(id) {
    const note = this.notes.get(id);
    return note?.mark || (note?.text?.trim() ? 'note' : '');
  }

  label(id, L) {
    return labels(L)[this.mark(id)] || '';
  }

  open(text, dialog, redraw, selected) {
    const { L } = text;
    const pages = {
      clues: L('Clues', 'Улики'),
      players: L('Players', 'Играчи'),
      votes: L('Votes', 'Гласове'),
    };
    dialog(
      L('Notebook', 'Бележник'),
      `<div id="ledger">
      <div class="ledger-tabs" role="group" aria-label="${L('Sections', 'Раздели')}">
        ${Object.entries(pages)
          .map(([key, title]) => `<button type="button" data-page="${key}">${title}</button>`)
          .join('')}
      </div>
      <div class="ledger-page"></div>
    </div>`,
    );
    const root = document.getElementById('ledger');
    const page = root.querySelector('.ledger-page');
    root.closest('dialog').addEventListener('close', () => root.remove(), { once: true });
    const render = (tab) => {
      for (const b of root.querySelectorAll('[data-page]'))
        b.setAttribute('aria-pressed', b.dataset.page === tab);
      page.innerHTML = this[tab](text);
      page.scrollTop = 0;
    };
    const edit = (id) => {
      const row = page.querySelector('[data-seat="' + id + '"]');
      const editor = page.querySelector('.ledger-editor');
      const expanded = row.getAttribute('aria-expanded') === 'true';
      editor?.remove();
      page.querySelector('[aria-expanded="true"]')?.setAttribute('aria-expanded', 'false');
      if (expanded) return;
      row.setAttribute('aria-expanded', 'true');
      const note = this.notes.get(id) || { mark: '', text: '' };
      const editorEl = document.createElement('div');
      editorEl.className = 'ledger-editor';
      editorEl.innerHTML = `<div>${['innocent', 'suspect'].map((key) => `<button type="button" data-mark="${key}" aria-pressed="${note.mark === key}">${labels(L)[key]}</button>`).join('')}</div>
        <textarea rows="2" maxlength="160" autocomplete="off" spellcheck="false"
          aria-label="${L('Private note for ', 'Лична бележка за ') + name(this.view.players[id])}"
          placeholder="${L('Write a private note…', 'Лична бележка…')}"></textarea>`;
      row.after(editorEl);
      const field = editorEl.querySelector('textarea');
      field.value = note.text;
      const save = () => {
        const oldMark = this.mark(id);
        const mark = editorEl.querySelector('[aria-pressed=true]')?.dataset.mark || '';
        this.notes.set(id, { mark, text: field.value });
        if (oldMark !== this.mark(id)) {
          const badge = row.querySelector('.ledger-mark');
          badge.dataset.mark = this.mark(id);
          badge.textContent = this.label(id, L);
          redraw();
        }
      };
      field.addEventListener('input', save);
      editorEl.addEventListener('click', (e) => {
        const mark = e.target.closest('[data-mark]');
        if (!mark) return;
        for (const b of editorEl.querySelectorAll('button'))
          b.setAttribute('aria-pressed', b === mark && b.getAttribute('aria-pressed') !== 'true');
        save();
      });
      page.scrollTop = row.offsetTop;
    };
    root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (button?.dataset.page) render(button.dataset.page);
      if (button?.dataset.seat) edit(Number(button.dataset.seat));
      if (button?.dataset.find) {
        const id = Number(button.dataset.find);
        render('players');
        edit(id);
        page.querySelector('[data-seat="' + id + '"]').focus({ preventScroll: true });
      }
    });
    render(selected == null ? 'clues' : 'players');
    if (selected != null) edit(selected);
  }

  clues(text) {
    const { L } = text;
    const s = this.view,
      me = s.players[s.id],
      side = team(me.role);
    const status = [];
    if (s.contract != null) status.push(text.line({ type: 'contract', target: s.contract }, s.players));
    if (s.allied) status.push(text.line({ type: 'allied' }, s.players));
    if (me.role === 'witch') {
      const protection = s.spent
        ? L('Protection used', 'Защитата е използвана')
        : L('Protection ready', 'Имаш защита');
      const poison = s.poison ? L('Poison ready', 'Имаш отрова') : L('Poison used', 'Отровата е използвана');
      status.push(protection + ' · ' + poison);
    } else if (me.role === 'gunner') {
      status.push(L('Bullets left', 'Оставащи патрони') + ' · ' + s.bullets);
    } else if (me.role === 'shadow' && s.spent) {
      status.push(L('Secret ballot used.', 'Тайният вот е използван.'));
    } else if (s.spent)
      status.push(
        me.role === 'medium'
          ? L('Revival used.', 'Връщането е използвано.')
          : L('Your protection has been used.', 'Защитата ти е използвана.'),
      );
    if (s.resigned)
      status.push(L('You gave up role checks to hunt.', 'Отказа се от проверките и вече ловуваш.'));
    return `<h3 data-team="${side}">${emblem(me.role)} ${clean(text.role(me.role))} · ${text.teams[side]}</h3>
      <p>${clean(text.book[me.role][1])} ${side === 'solo' ? '' : clean(text.goals[side])}</p>
      ${status.map((line) => `<p><b>${clean(line)}</b></p>`).join('')}
      <h3>${L('Private clues', 'Лични улики')}</h3>
      ${
        s.info.length
          ? s.info
              .slice()
              .reverse()
              .map((e) => `<p>${L('Night', 'Нощ')} ${clean(e.round)} · ${clean(text.line(e, s.players))}</p>`)
              .join('')
          : '<p>' + L('No new clues yet.', 'Все още няма нови улики.') + '</p>'
      }
      <h3>${L('Roles you know', 'Известни роли')}</h3>
      ${s.players
        .filter((p) => p.role)
        .map(
          (p) =>
            `<button type="button" data-find="${p.id}" data-team="${team(p.role)}">${emblem(p.role)} ${name(p)} <b>${clean(text.role(p.role))}</b></button>`,
        )
        .join('')}`;
  }

  players({ L, role, teams, line }) {
    const report = (r) =>
      r.type === 'compare'
        ? clean(line(r, this.view.players))
        : clean(number(r.target)) + ' · ' + clean(r.finding ? role(r.finding) : teams[r.side]);
    return (
      `<p>${L('Choose a player to write a private note for this match.', 'Избери играч за лична бележка до края на играта.')}</p>` +
      this.view.players
        .map((p) => {
          const claims = this.claims.get(p.id);
          const reports = this.reports.filter((r) => r.by === p.id);
          return `<button type="button" data-seat="${p.id}" aria-expanded="false">
          ${avatar(p)}<span>${name(p)} · ${p.bot ? L('Bot', 'Бот') : p.id === this.view.id ? L('You', 'Ти') : L('Player', 'Играч')}
          ${p.role ? `<strong data-team="${team(p.role)}">${emblem(p.role)} ${L('Known', 'Роля')} · ${clean(role(p.role))}</strong>` : ''}
          ${claims ? `<small>${L('Claimed', 'Заявява')} · ${claims.map((r) => clean(role(r))).join(' → ')}</small>` : ''}
          ${reports.map((r) => `<small>${L('Says', 'Твърди')} ${report(r)}</small>`).join('')}
          </span><span class="ledger-mark" data-mark="${this.mark(p.id)}">${this.label(p.id, L)}</span>
        </button>`;
        })
        .join('')
    );
  }

  votes({ L }) {
    const people = this.view.players;
    if (!this.ballots.length)
      return (
        '<p>' +
        L(
          'Public votes appear here after the first count.',
          'Тук ще видиш гласовете след първото гласуване.',
        ) +
        '</p>'
      );
    return this.ballots
      .map(
        (
          v,
        ) => `<h3>${L('Day', 'Ден')} ${clean(v.round)} · ${v.out === null ? L('No one voted out', 'Никой не отпадна') : name(people[v.out]) + L(' voted out', ' отпада')}</h3>
      ${
        v.hidden
          ? '<p>' + L('Secret ballot. Votes are hidden.', 'Таен вот. Гласовете са скрити.') + '</p>'
          : v.groups.length
            ? v.groups
                .map(
                  (g) => `<button type="button" data-find="${g.target}"><span>${name(people[g.target])}
        <small>${L('Voted by', 'Гласували против')} · ${g.voters.map(({ by, weight }) => number(by) + (weight === 2 ? ' ×2' : '')).join(', ')}</small></span><b>${g.total}</b></button>`,
                )
                .join('')
            : '<p>' + L('No votes cast.', 'Няма подадени гласове.') + '</p>'
      }`,
      )
      .join('');
  }
}
export const ledger = new Notebook();
