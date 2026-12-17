// The host owns the deck, private clues and bot decisions. Only view() goes over the wire.
import { prompt } from './talk.mjs?v=8';
import { parseChat } from './conversation.mjs?v=8';
import { personalities } from './personalities.mjs?v=8';
import { choices, phases, composition } from './settings.mjs?v=8';
export { phases };
const villagers = ['oracle', 'aura', 'tracker', 'twin', 'twin', 'bell', 'medium', 'loud'];
const protectors = ['guard', 'bodyguard', 'briar'];
const pack = ['alpha', 'wolf', 'wolfseer', 'junior'];
const voters = ['fool', 'headhunter'];
const killers = ['killer', 'arsonist'];
export const roles = [
  ...new Set(villagers),
  ...protectors,
  ...pack,
  ...voters,
  ...killers,
  'witch',
  'gunner',
  'detective',
  'shadow',
  'flower',
  'beast',
];
export const team = (role) =>
  pack.includes(role) || role === 'shadow'
    ? 'pack'
    : voters.includes(role) || killers.includes(role)
      ? 'solo'
      : 'village';
export const activeTeams = (deck) =>
  ['village', 'pack', 'solo'].filter((side) => deck.some((role) => team(role) === side));
export const hasKiller = (deck) => deck.some((role) => killers.includes(role));
function roster({
  size = 16,
  lineup = 'classic',
  protectors: guards = shuffled(protectors).slice(0, 2),
  voting = pick(voters),
  killer = pick(killers),
}) {
  if (
    !choices.size.includes(size) ||
    !choices.lineup.includes(lineup) ||
    guards.length !== 2 ||
    new Set(guards).size !== 2 ||
    !guards.every((r) => protectors.includes(r)) ||
    !voters.includes(voting) ||
    !killers.includes(killer)
  )
    throw Error('Invalid role setup');
  const count = composition(size);
  const eclipse = size >= 10 && (lineup === 'eclipse' || (lineup === 'rotate' && Math.random() < 0.5));
  if (eclipse) {
    const village = [
      'oracle',
      guards[0],
      'bell',
      'detective',
      'witch',
      ...(size >= 11 ? ['gunner'] : []),
      'medium',
      'aura',
      'flower',
      'beast',
    ];
    return [
      ...village.slice(0, count.village),
      ...['shadow', 'wolfseer', 'junior', 'alpha'].slice(0, count.pack),
      voting,
      killer,
    ];
  }
  if (size === 16) return [...villagers, ...guards, ...pack, voting, killer];
  const village = [
    'oracle',
    guards[0],
    'bell',
    'tracker',
    'medium',
    'aura',
    guards[1],
    'loud',
    protectors.find((r) => !guards.includes(r)),
  ];
  return [
    ...village.slice(0, count.village),
    ...['wolf', 'wolfseer', 'junior', 'alpha'].slice(0, count.pack),
    ...[voting, killer].slice(0, count.solo),
  ];
}

const informer = (p) => ['oracle', 'aura', 'detective'].includes(p.role);
const investigator = (p) => ['oracle', 'aura'].includes(p.role) || (p.role === 'wolfseer' && !p.resigned);
const hunter = (p) => p.side === 'pack' && !investigator(p);
const personality = (p) => personalities[p.persona] || personalities[0];
export const voteWeight = (role, phase, mandate, hidden = false) =>
  (phase === 'night' && role === 'alpha') ||
  (phase === 'vote' && ((role === 'bell' && mandate) || (hidden && team(role) === 'pack')))
    ? 2
    : 1;
const aura = (p) =>
  ['alpha', 'medium', 'gunner', 'witch', 'beast'].includes(p.role) || p.side === 'solo'
    ? 'unknown'
    : p.side === 'pack'
      ? 'evil'
      : 'good';
// A bot can dispute an exact role only from its own knowledge.
function knownRole(observer, subject) {
  if (
    observer === subject ||
    subject.revealed ||
    !subject.alive ||
    (observer.side === 'pack' && subject.side === 'pack') ||
    (observer.role === 'twin' && subject.role === 'twin')
  )
    return subject.role;
  return observer.info.find((e) => e.target === subject.id && e.type === 'read')?.role;
}
function knownSide(observer, subject) {
  const role = knownRole(observer, subject);
  if (role) return team(role);
  const clue = observer.info.find((e) => e.target === subject.id && e.type === 'aura');
  return clue?.aura === 'good' ? 'village' : clue?.aura === 'evil' ? 'pack' : null;
}

const chatText = (value) =>
  value
    .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .trim()
    .slice(0, 160);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function shuffled(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Defaults keep older avatars and new bots expressive without assigning a gender.
const faces = {
  eyes: [0, 2, 1, 3, 1, 4, 0, 2, 1, 3, 5, 4, 0, 2, 1, 4],
  beard: [0, 0, 0, 0, 0, 4, 0, 1, 0, 2, 0, 0, 0, 5, 0, 3],
  details: [3, 0, 2, 1, 1, 0, 3, 4, 2, 0, 1, 5, 3, 0, 2, 4],
};
export function profile(data = {}) {
  const number = (n, max, fallback = 0) => (Number.isInteger(n) && n >= 0 && n < max ? n : fallback);
  const mask = number(data?.mask, 16);
  const name =
    typeof data?.name === 'string'
      ? data.name
          .replace(/[^\p{L}\p{N} _-]/gu, '')
          .trim()
          .slice(0, 14)
      : '';
  return {
    name: name || 'Echo',
    mask,
    skin: number(data?.skin, 6),
    hair: number(data?.hair, 8),
    coat: number(data?.coat, 6),
    hat: number(data?.hat, 10),
    eyes: number(data?.eyes, 6, faces.eyes[mask]),
    beard: number(data?.beard, 6, faces.beard[mask]),
    details: number(data?.details, 6, faces.details[mask]),
    iris: number(data?.iris, 6, (mask * 5 + 1) % 6),
  };
}
export function tally(ballots, priority) {
  const counts = new Map();
  for (const id of ballots) counts.set(id, (counts.get(id) || 0) + 1);
  const max = Math.max(...counts.values());
  const top = [...counts.keys()].filter((id) => counts.get(id) === max);
  if (priority === 'pack' && top.length > 1) return pick(top);
  return top.length === 1 ? top[0] : top.includes(priority) ? priority : null;
}
export class Game {
  constructor(humans, now = Date.now(), options = {}) {
    if (!humans.length || humans.length > 16) throw Error('Invalid party');
    const { size = 16, timings = phases } = options;
    if (
      humans.length > size ||
      (options.fill === false && humans.length !== size) ||
      !Object.keys(phases).every((key) => choices[key].includes(timings[key]))
    )
      throw Error('Invalid room settings');
    this.timings = { night: timings.night, day: timings.day, vote: timings.vote };
    this.roster = roster(options);
    const deck = shuffled(this.roster);
    const cast = shuffled(personalities.map((_, i) => i));
    this.humanSeats = shuffled(deck.map((_, i) => i)).slice(0, humans.length);
    const names = new Set(humans.map((h) => profile(h).name.toLowerCase()));
    const occupied = new Set(humans.map((h) => profile(h).mask));
    const styles = shuffled(Array.from({ length: 16 }, (_, i) => i).filter((i) => !occupied.has(i)));
    this.players = Array.from({ length: size }, (_, id) => {
      const human = this.humanSeats.indexOf(id);
      const bot = human < 0,
        role = deck[id];
      const persona = bot ? cast.pop() : null;
      let name = personalities[persona]?.name;
      if (bot) {
        for (let i = 2; names.has(name.toLowerCase()); i++) name = personalities[persona].name + '-' + i;
        names.add(name.toLowerCase());
      }
      const looks = bot
        ? {
            name,
            mask: styles.pop(),
            skin: id % 6,
            hair: (id * 3) % 8,
            coat: (id * 5 + Math.floor(id / 6)) % 6,
            hat: (id + Math.floor(id / 6)) % 10,
          }
        : profile(humans[human]);
      return {
        ...looks,
        id,
        bot,
        role,
        side: team(role),
        alive: true,
        spent: false,
        mandate: false,
        bullets: role === 'gunner' ? 2 : 0,
        poison: role === 'witch',
        claims: null,
        revealed: false,
        suspicion: Array(size).fill(0),
        persona,
        trust: bot ? personalities[persona].trust : 1,
        tag: null,
        injured: false,
        resigned: false,
        bluff: pick(['loud', 'tracker', ...protectors, 'twin'].filter((r) => deck.includes(r))),
        last: null,
        info: [],
        asked: -1,
      };
    });
    this.logs = [];
    this.reports = [];
    this.lastVote = null;
    this.serial = 0;
    this.round = 1;
    this.marks = [];
    this.winner = null;
    this.contractor = this.players.find((p) => p.role === 'headhunter');
    if (this.contractor) this.contractor.contract = this.nextContract();
    this.enter('night', now);
  }
  nextContract() {
    return (
      pick(this.living.filter((p) => p.side === 'village' && !['bell', 'gunner', 'flower'].includes(p.role)))
        ?.id ?? null
    );
  }
  updateContract() {
    const hh = this.contractor;
    if (!hh?.alive || hh.contract === null || this.players[hh.contract].alive) return;
    hh.contract = this.phase === 'night' && this.round === 1 ? this.nextContract() : null;
    hh.allied = hh.contract === null;
    this.log(hh.allied ? 'allied' : 'contract', { target: hh.contract }, hh.id);
  }
  replaceGuest(id) {
    const p = this.players[id];
    const used = new Set(this.players.map((q) => q.persona));
    p.persona = pick(personalities.map((_, i) => i).filter((i) => !used.has(i)));
    p.bot = true;
    p.trust = personality(p).trust;
    this.log('left', { target: id });
    if (p.alive && (this.phase !== 'night' || p.side === 'pack') && p.choice === null)
      this.talkers.unshift(p);
  }
  get living() {
    return this.players.filter((p) => p.alive);
  }
  log(type, data = {}, to = null) {
    const persona = this.players[data.by]?.persona;
    this.logs.push({
      type,
      ...data,
      ...(Number.isInteger(persona) ? { persona } : {}),
      to,
      seq: ++this.serial,
    });
    if (this.logs.length > 240) this.logs.shift();
  }
  enter(phase, now) {
    this.phase = phase;
    if (phase === 'night') this.hidden = false;
    // Bot powers have one decision window each. Never run one decision per animation frame.
    this.specialAt = null;
    if (
      (phase === 'night' && this.round > 1 && this.living.some((p) => p.bot && p.poison)) ||
      (phase === 'vote' &&
        this.living.some(
          (p) =>
            p.bot &&
            (p.bullets ||
              (p.role === 'shadow' && !p.spent) ||
              (p.role === 'bell' && p.revealed && !p.mandate)),
        ))
    ) {
      this.specialAt = now + this.timings[phase] * (phase === 'night' ? 420 : 560);
    }
    this.settling = false;
    this.reconsidered = false;
    this.turn = (this.turn || 0) + 1;
    this.started = now;
    this.ends = now + (this.timings[phase] || 0) * 1000;
    this.talkAt = now + (phase === 'vote' ? 1100 : 2250);
    this.replies = [];
    this.talkers = this.living
      .filter((p) => p.bot)
      .map((p) => ({ p, order: personality(p).initiative + Math.random() * 0.8 }))
      .sort((a, b) => a.order - b.order)
      .map(({ p }) => p);
    for (const p of this.players) {
      p.checked = false;
      p.choice = null;
      p.pair = [];
      if (phase === 'night') p.pardon = null;
      if (p.role === 'arsonist') {
        p.dousing = [];
        p.igniting = false;
      }
      p.asked = -1;
      p.askedCheckBy = false;
      p.askedCheck = -1;
      if (phase !== 'vote') p.lastReport = null;
      p.sharedSuspects = false;
      p.accused = false;
      p.declared = false;
      p.reported = false;
    }
    this.log(phase, { round: this.round });
    if (phase === 'day') {
      this.daySeq = this.serial;
      // Witnesses speak after the opening, leaving time to answer before voting.
      const duration = this.ends - now;
      for (const p of this.talkers) {
        const mind = personality(p);
        const timing = this.hasLead(p)
          ? 0.16 + Math.random() * 0.22
          : 0.09 + (1 - mind.initiative) * 0.46 + Math.random() * 0.41;
        p.speakAt = now + duration * timing;
      }
      if (this.round === 1) {
        // A quiet seat can still answer a direct question or react to evidence.
        for (const p of this.talkers) {
          const timing = this.hasLead(p)
            ? 0.1 + Math.random() * 0.19
            : informer(p)
              ? 0.17 + Math.random() * 0.18
              : 0.38 + Math.random() * 0.54;
          p.speakAt = now + Math.min(duration, 60000) * timing;
        }
      } else {
        const opener = this.talkers.findLast((p) => !informer(p) && !this.hasLead(p));
        if (opener && this.talkers.length >= 5) opener.speakAt = now + 3800 + Math.random() * 2500;
      }
      this.talkers.sort((a, b) => b.speakAt - a.speakAt);
      this.talkAt = now + 3200 + Math.random() * 2400;
    }
    if (phase === 'night') {
      // Old votes lose their influence. Confirmed private clues never expire.
      for (const p of this.living) p.suspicion = p.suspicion.map((v) => v * 0.62);
      const pack = this.living.filter((p) => p.side === 'pack');
      if (pack.length === 1 && investigator(pack[0])) this.resign(pack[0]);
      // Let the pack gather evidence before choosing its target.
      this.talkers = this.talkers
        .filter((p) => p.side === 'pack')
        .sort((a, b) => Number(investigator(a)) - Number(investigator(b)));
      for (const p of this.living.filter((q) => q.bot && q.role === 'junior')) this.tagBot(p);
      if (this.round === 1) {
        for (const p of this.players.filter((p) => !p.bot))
          this.log('brief', { role: p.role, side: p.side }, p.id);
        const hh = this.contractor;
        if (hh) this.log('contract', { target: hh.contract }, hh.id);
      }
    }
  }
  targets(p) {
    if (!p.alive || this.winner || p.checked || this.settling) return [];
    if (this.phase === 'night' && p.role === 'medium')
      return p.spent ? [] : this.players.filter((q) => !q.alive && q.side === 'village').map((q) => q.id);
    return this.living
      .filter((q) => {
        if (this.phase === 'night' && p.role === 'beast') return true;
        if (p === q) return false;
        if (this.phase !== 'night') return true;
        if (p.side === 'pack') return q.side !== 'pack';
        if (p.role === 'killer') return true;
        if (p.role === 'tracker') return p.pair.length < 2 || p.pair.includes(q.id);
        if (p.role === 'detective') return true;
        if (p.role === 'witch') return !p.spent;
        if (p.role === 'arsonist')
          return (
            !p.igniting && !this.marks.includes(q.id) && (p.dousing.length < 2 || p.dousing.includes(q.id))
          );
        if (p.role === 'briar' && p.injured) return false;
        return ['oracle', 'aura', 'tracker', 'guard', 'briar', 'bodyguard', 'loud'].includes(p.role);
      })
      .map((q) => q.id);
  }
  compare(p, first, second) {
    const a = this.players[first],
      b = this.players[second];
    if (p.checked || p.role !== 'detective' || !a?.alive || !b?.alive || a === b || a === p || b === p)
      return false;
    p.pair = [first, second];
    p.checked = true;
    const same = a.side === b.side && a.side !== 'solo';
    this.clue(p, { type: 'comparison', target: first, other: second, same });
    return true;
  }
  announcePair(p, { target, other, same }, text) {
    if (
      p.reported ||
      p.revealed ||
      (p.declared && p.claims !== 'detective') ||
      !this.roster.includes('detective') ||
      target === other ||
      typeof same !== 'boolean' ||
      ![target, other].every((i) => Number.isInteger(i) && i !== p.id && !!this.players[i])
    )
      return false;
    p.reported = true;
    p.declared = true;
    this.claim(p, 'detective', undefined, { combined: true });
    this.log('compare', { by: p.id, target, other, same, text });
    // A public comparison is a claim. Only a known village anchor makes it useful.
    for (const observer of this.living) {
      if (observer.side !== 'village') continue;
      for (const [a, b] of [
        [target, other],
        [other, target],
      ]) {
        if (knownSide(observer, this.players[a]) === 'village' && !knownSide(observer, this.players[b]))
          observer.suspicion[b] += (same ? -1.8 : 2.5) * (observer === p ? 1.8 : observer.trust);
      }
    }
    return true;
  }
  eclipse(p) {
    if (!p.alive || p.role !== 'shadow' || p.spent || this.hidden || !['day', 'vote'].includes(this.phase))
      return false;
    p.spent = true;
    this.hidden = true;
    this.log('eclipse');
    return true;
  }
  // Powers that remove a player immediately must invalidate that seat's pending actions.
  strikeNow(p, q, kind, now) {
    if (!p.alive || !q?.alive || q === p) return false;
    if (kind === 'shoot') {
      if (
        p.role !== 'gunner' ||
        !p.bullets ||
        p.fired === this.round ||
        !(this.phase === 'vote' || (this.phase === 'day' && this.round > 1))
      )
        return false;
      p.bullets--;
      p.fired = this.round;
      p.revealed = true;
      p.claims = null;
      this.log('shot', { target: p.id, visit: q.id });
      this.settleReports(p);
    } else {
      if (kind !== 'poison' || p.role !== 'witch' || this.phase !== 'night' || this.round === 1 || !p.poison)
        return false;
      p.poison = false;
      this.log('poisoned', { target: q.id }, p.id);
    }
    this.remove(q, kind === 'shoot' ? 'gunner' : 'poison');
    this.talkers = this.talkers.filter((t) => t.alive);
    for (const a of this.players) {
      if (
        !a.alive ||
        (a.choice !== null &&
          !this.players[a.choice].alive &&
          !(a.role === 'medium' && this.phase === 'night') &&
          !a.checked)
      )
        a.choice = null;
      if (!a.checked) a.pair = a.pair.filter((i) => this.players[i].alive);
      if (a.dousing) a.dousing = a.dousing.filter((i) => this.players[i].alive);
    }
    this.reconsidered = false;
    this.updateContract();
    this.winner = this.outcome(false);
    if (this.winner) this.enter('end', now);
    else if (this.phase === 'night') {
      const pack = this.living.filter((a) => a.side === 'pack');
      if (pack.length === 1 && investigator(pack[0]) && !pack[0].checked) this.resign(pack[0]);
    }
    return true;
  }
  botPowers(now) {
    this.specialAt = null;
    for (const p of this.living) {
      if (!p.bot || !p.alive || this.winner) continue;
      if (this.phase === 'vote' && p.role === 'bell' && p.revealed && !p.mandate) this.revealMayor(p);
      if (this.phase === 'vote' && p.role === 'shadow' && !p.spent) {
        const wolves = this.living.filter((a) => a.side === 'pack');
        const endangered = wolves.some((a) => this.living.filter((v) => v.choice === a.id).length >= 2);
        if (endangered || wolves.length * 3 >= this.living.length) this.eclipse(p);
      }
      const poison = this.phase === 'night' && p.poison;
      if (!poison && !(this.phase === 'vote' && p.bullets)) continue;
      // Use public evidence only. Repeated accusations by one player aren't a second witness.
      const targets = this.living.filter(
        (q) =>
          q !== p &&
          !q.revealed &&
          q.claims !== 'fool' &&
          (poison ||
            p.choice !== q.id ||
            this.hidden ||
            this.living.filter((v) => v.choice === q.id).length < Math.floor(this.living.length / 2)),
      );
      const candidate = targets
        .sort((a, b) => p.suspicion[b.id] - p.suspicion[a.id])
        .find((q) => {
          const reports = this.reports.filter(
            (r) => r.target === q.id && (r.side === 'pack' || killers.includes(r.finding)),
          );
          const witnesses = new Set(reports.map((r) => r.by));
          // A contradictory investigation from a different seat calls for discussion first.
          if (this.reports.some((r) => r.target === q.id && r.side === 'village')) return false;
          const exposed =
            q.claims &&
            this.players.some((a) => a !== q && (a.revealed || !a.alive) && a.role === q.claims) &&
            this.roster.filter((role) => role === q.claims).length === 1;
          return p.suspicion[q.id] >= 3 && (witnesses.size >= 2 || (witnesses.size === 1 && exposed));
        });
      if (candidate) this.strikeNow(p, candidate, poison ? 'poison' : 'shoot', now);
    }
  }
  resign(p) {
    p.resigned = true;
    p.choice = null;
    this.log('resigned', { target: p.id }, 'pack');
  }
  clue(p, detail) {
    const clue = { ...detail, round: this.round };
    p.info.push(clue);
    this.log(clue.type, clue, p.id);
  }
  inspect(p) {
    const q = this.players[p.choice];
    if (!investigator(p) || p.checked || !q?.alive) return false;
    p.checked = true;
    if (p.role === 'wolfseer') {
      // Only the pack receives the scout's result. It never counts as a hunt vote.
      for (const ally of this.players.filter((a) => a.side === 'pack')) {
        this.clue(ally, { type: 'read', target: q.id, role: q.role, side: q.side, pack: true });
        // A human scout may report after the bots have raised their signs.
        if (
          ally.bot &&
          ally.alive &&
          hunter(ally) &&
          ally.choice !== null &&
          ally.choice !== q.id &&
          ['guard', 'medium', 'oracle'].includes(q.role) &&
          q.id !== this.repulsed
        ) {
          ally.choice = q.id;
          this.log('hunt', { by: ally.id, target: q.id }, 'pack');
        }
      }
    } else if (p.role === 'aura') {
      this.clue(p, { type: 'aura', target: q.id, aura: aura(q) });
    } else this.clue(p, { type: 'read', target: q.id, role: q.role, side: q.side });
    return true;
  }
  tagBot(p) {
    const opponents = this.living.filter((q) => q.side !== 'pack');
    const threat = opponents.filter((q) =>
      ['oracle', 'medium', 'guard'].includes(p.info.find((e) => e.target === q.id)?.role || q.claims),
    );
    p.tag = pick(threat.length ? threat : opponents)?.id ?? null;
  }
  view(id) {
    const me = this.players[id];
    const reveal = (p) =>
      this.winner ||
      p === me ||
      !p.alive ||
      p.revealed ||
      (me.side === 'pack' && p.side === 'pack') ||
      (me.role === 'twin' && p.role === 'twin') ||
      me.info.some((e) => e.type === 'read' && e.target === p.id);
    return {
      id,
      phase: this.phase,
      round: this.round,
      turn: this.turn,
      winner: this.winner,
      won:
        !!this.winner &&
        (this.winner === me.side ||
          this.winner === me.role ||
          (!!me.allied && (this.winner === 'pack' || killers.includes(this.winner)))),
      roster: this.roster,
      settling: this.settling,
      required: Math.max(1, Math.floor(this.living.length / 2)),
      remaining: this.ends - Date.now(),
      targets: this.targets(me),
      choice: me.choice,
      pardon: me.pardon ?? null,
      trap: me.trap ?? null,
      pair: me.pair.slice(),
      hidden: !!this.hidden,
      bullets: me.bullets,
      poison: me.poison,
      fired: me.fired === this.round,
      duration: this.timings[this.phase] || 0,
      declared: me.declared,
      accused: me.accused,
      reported: me.reported,
      asked: me.asked,
      askedCheck: me.askedCheck,
      myClaim: me.claims,
      marked: me.role === 'arsonist' ? this.marks.filter((id) => this.players[id].alive) : [],
      dousing: me.dousing || [],
      igniting: !!me.igniting,
      contract: me.contract ?? null,
      allied: !!me.allied,
      spent: me.spent,
      checked: me.checked,
      resigned: me.resigned,
      injured: me.injured,
      tag: me.tag,
      canInspect: this.phase === 'night' && me.alive && investigator(me) && !me.checked,
      info: me.info,
      players: this.players.map((p) => ({
        ...profile(p),
        id: p.id,
        bot: p.bot,
        alive: p.alive,
        role: reveal(p) ? p.role : null,
        revealed: p.revealed,
        mandate: p.mandate,
        vote:
          (this.phase === 'vote' && !this.hidden) ||
          (this.phase === 'night' && me.side === 'pack' && hunter(p))
            ? p.choice
            : null,
      })),
      logs: this.logs
        .filter(
          (e) =>
            e.to === null ||
            e.to === id ||
            (e.to === 'pack' && me.side === 'pack') ||
            (Array.isArray(e.to) && e.to.includes(id)),
        )
        .slice(-85)
        .map(({ to, ...e }) => e),
    };
  }
  revealMayor(p) {
    if (p.role !== 'bell' || p.mandate || !p.alive || !['day', 'vote'].includes(this.phase)) return false;
    p.revealed = true;
    p.mandate = true;
    p.claims = null;
    this.log('mayor', { target: p.id, role: p.role });
    this.settleReports(p);
    return true;
  }
  claim(p, role, denies, { text, combined } = {}) {
    if (p.claims === role || p.revealed) return false;
    if (!combined) this.log('claim', { by: p.id, role, denies, text });
    if (p.claims) {
      this.log('changed', { target: p.id, role: p.claims });
      this.doubt(p.id, 3);
    }
    p.claims = role;
    const available =
      this.roster.filter((r) => r === role).length -
      this.players.filter((q) => (!q.alive || q.revealed) && q.role === role).length;
    // A counterclaim matters privately even before both players have spoken.
    for (const q of this.living) {
      if (q !== p && q.role === role && available === 1) q.suspicion[p.id] += 3;
    }
    if (this.living.filter((q) => q.claims === role).length > available) {
      for (const q of this.living.filter((q) => q.claims === role)) this.doubt(q.id, 2);
      this.log('conflict', { role });
    }
    return true;
  }
  doubt(id, weight) {
    for (const q of this.living) q.suspicion[id] += weight * q.trust;
  }
  question(p, q, now, text, checks = false) {
    const field = checks ? 'askedCheck' : 'asked';
    if (p[field] === q.id || q.revealed) return false;
    p[field] = q.id;
    this.log(checks ? 'askCheck' : 'ask', { by: p.id, target: q.id, text });
    this.queueReply(q, now, undefined, checks, p.id);
    return true;
  }
  respond(p, reason, target, other, extra = {}, to = null) {
    this.log(
      'response',
      { by: p.id, reason, target, other, variant: Math.floor(Math.random() * 3), ...extra },
      to,
    );
  }
  // One speaker answers an open question. Targeted requests stay with the addressed player.
  listen(p, text, now) {
    const request = prompt(text, this.players, p.id);
    if (!request) return;
    const { topic, target } = request;
    const q = this.players[target];
    if (q && !q.alive) return;
    const pack = this.phase === 'night';
    const bots = this.living.filter((a) => a.bot && (!pack || a.side === 'pack'));
    if (!bots.length) return;
    if (pack) {
      if (!['vote', 'check'].includes(topic)) return;
      if (q?.side === 'pack') return;
      const wolf = bots.find((a) => (topic === 'check' ? investigator(a) && !a.checked : hunter(a)));
      if (wolf && !this.replies.some((r) => r.id === wolf.id))
        this.schedule(wolf, now, { topic, from: p.id, target, pack: true });
      return;
    }
    const history = this.discussion();
    // Resolve a pronoun against the last public speaker only, never against a secret role.
    if (topic.startsWith('follow')) {
      const last = history.at(-2);
      const speaker = this.players[last?.by];
      if (!speaker?.bot || !speaker.alive) return;
      if (topic === 'followWhy') {
        if (!this.replies.some((r) => r.id === speaker.id))
          this.schedule(speaker, now, { topic: 'why', target: last.target ?? p.id, from: p.id });
      } else this.queueReply(speaker, now, undefined, topic === 'followCheck', p.id);
      return;
    }
    const direct = ['address', 'explain', 'cc'].includes(topic);
    if (direct && !q?.bot) return;
    if (topic === 'address' && this.phase === 'day') return this.queueReply(q, now, undefined, true, p.id);
    // Suggestions influence a later action, without outing the healer or investigator.
    if (this.phase === 'day' && ['protect', 'check'].includes(topic)) {
      for (const a of bots)
        if (
          a !== q &&
          (topic === 'check' ? informer(a) : ['guard', 'bodyguard', 'briar', 'witch'].includes(a.role))
        )
          a.request = { target, round: this.round + 1, from: p.id };
    }
    if (this.replies.some((r) => r.topic && r.from === p.id)) return;
    if (history.filter((e) => e.type === 'response' && e.replyTo === p.id).length >= 4) return;
    const anchor =
      topic === 'info'
        ? bots
            .filter((a) => informer(a) && !a.reported && !a.revealed && a.info.at(-1)?.round === this.round)
            .sort((a, b) => Number(this.hasLead(b)) - Number(this.hasLead(a)))[0]
        : null;
    // If someone was challenged, let the accuser explain their own reasoning.
    const accuser =
      topic === 'why' &&
      history.findLast(
        (e) =>
          e.target === target &&
          ['report', 'accuse', 'lean', 'distrust', 'ask'].includes(e.type) &&
          this.players[e.by].bot &&
          this.players[e.by].alive,
      );
    const available = bots.filter((a) => !this.replies.some((r) => r.id === a.id));
    const candidate = direct
      ? q
      : anchor ||
        this.players[accuser?.by] ||
        pick(available.filter((a) => a !== q && a.id !== history.at(-2)?.by)) ||
        pick(available);
    if (candidate && !this.replies.some((r) => r.id === candidate.id))
      this.schedule(candidate, now, { topic, target, from: p.id });
  }
  answerPrompt(p, { topic, target, from, pack }, now) {
    if (!p.bot || !p.alive) return;
    const q = this.players[target];
    if (pack) {
      if (this.phase !== 'night' || p.side !== 'pack') return;
      if (topic === 'check' && q?.alive && investigator(p) && this.targets(p).includes(target)) {
        p.choice = target;
        this.inspect(p);
      } else if (hunter(p)) {
        p.choice = p.choice ?? this.choose(p, this.targets(p));
        if (p.choice !== null) this.respond(p, 'pack', p.choice, undefined, {}, 'pack');
      }
      return;
    }
    const history = this.discussion(),
      say = (reason, a, b, extra) => this.respond(p, reason, a, b, { replyTo: from, ...extra });
    if (topic === 'hello') return say('hello');
    if (topic === 'cc') return say(p.claims ? 'counter' : 'why', from);
    if (topic === 'info' && this.phase === 'day' && informer(p) && p.lastReport)
      return this.log('recap', p.lastReport);
    if (
      topic === 'info' &&
      this.phase === 'day' &&
      informer(p) &&
      !p.reported &&
      !p.revealed &&
      p.info.at(-1)?.round === this.round
    )
      return this.shareOpening(p, now, true);
    if (topic === 'check' || topic === 'protect') {
      if (!q?.alive) return;
      return say(p.suspicion[target] >= 3 && topic === 'protect' ? 'decline' : topic, target);
    }
    const about = topic === 'explain' ? from : target;
    const evidence = history.filter(
      (e) =>
        e.type === 'report' && this.players[e.target].alive && (about === undefined || e.target === about),
    );
    const danger = evidence.findLast((e) => e.side === 'pack' || killers.includes(e.finding));
    const report = danger || evidence.at(-1);
    if (report) {
      if (report.by === p.id && p.lastReport) return this.log('recap', p.lastReport);
      if (danger && evidence.some((e) => e.target === danger.target && e.side === 'village'))
        return say('disputed', danger.target);
      if (danger && topic === 'vote' && danger.target === p.id) return say('notMe');
      if (report.side === 'unknown') return say('unclear', report.target);
      if (report.side === 'village') return say('safe', report.target, report.by);
      if (danger) return say(topic === 'vote' ? 'read' : 'trail', report.target, report.by);
    }
    const pair = history.findLast(
      (e) => e.type === 'compare' && !e.same && (about === undefined || [e.target, e.other].includes(about)),
    );
    if (pair) return say('pair', pair.target, pair.other);
    const rival = this.living.find(
      (a) =>
        a.claims &&
        this.living.filter((b) => b.claims === a.claims).length >
          this.roster.filter((r) => r === a.claims).length &&
        (about === undefined || a.id === about),
    );
    if (rival)
      return say('conflict', rival.id, this.living.find((b) => b !== rival && b.claims === rival.claims).id);
    if (about !== undefined && history.some((e) => e.by === p.id && e.type === 'ask' && e.target === about))
      return say('pressure', about);
    if (
      about !== undefined &&
      history.some(
        (e) => e.by === p.id && ['lean', 'accuse', 'distrust'].includes(e.type) && e.target === about,
      )
    )
      return say('hunch', about);
    if (about !== undefined && !this.players[about].claims && !this.players[about].revealed)
      return say('noRead', about);
    return say('wait');
  }
  shareOpening(p, now, requested = false) {
    const clue = p.info.at(-1);
    if (!clue || clue.round !== this.round || p.reported || p.revealed) return;
    if (clue.type === 'comparison') return this.announcePair(p, clue);
    if (clue.type === 'suspects') return this.shareSuspects(p, clue);
    if (!['read', 'aura'].includes(clue.type)) return;
    const q = this.players[clue.target];
    if (!q.alive || q.revealed) {
      if (requested) return this.log('checkedOut', { by: p.id, target: q.id });
      return;
    }
    if (clue.role === 'fool') {
      const warned = this.discussion().some((e) => e.type === 'foolWarning' && e.by === p.id);
      if (!warned) this.doubt(q.id, -3);
      if (requested || !warned) this.log('foolWarning', { by: p.id, target: q.id });
      return;
    }
    const side = clue.side || { good: 'village', evil: 'pack', unknown: 'unknown' }[clue.aura];
    // A positive Seer result need not name the Doctor for the wolves.
    const finding = side === 'village' ? undefined : clue.role;
    const contested = this.living.some((a) => a !== p && a.claims === p.role);
    const claim = requested || contested || p.claims || finding || Math.random() < 0.08 ? p.role : undefined;
    return this.report(p, q.id, side, now, { claim, finding });
  }
  opening(p, now, history) {
    if (informer(p) || this.hasLead(p)) return this.shareOpening(p, now);
    if (p.claims || p.revealed || history.some((e) => e.by === p.id)) return;
    if (['flower', 'beast'].includes(p.role) && Math.random() < (p.role === 'flower' ? 0.48 : 0.34))
      return this.claim(p, p.role);
    // At most one unrelated voice. Ask about a real lead instead of guessing at random.
    if (history.some((e) => ['ask', 'lead', 'response', 'check', 'why'].includes(e.type))) return;
    if (Math.random() > 0.05 + personality(p).curiosity * 0.12) return;
    const lead = history.findLast((e) => e.type === 'report' && e.side === 'pack');
    if (lead && lead.target !== p.id && !this.players[lead.target].claims)
      return this.question(p, this.players[lead.target], now);
    const pair = history.findLast((e) => e.type === 'compare' && !e.same);
    if (pair && ![pair.target, pair.other].includes(p.id))
      return this.respond(p, 'pair', pair.target, pair.other);
    if (!history.length) return this.respond(p, 'waitInfo');
    const read = history.findLast((e) => e.type === 'report' && e.side === 'unknown');
    if (read && read.target !== p.id) return this.respond(p, 'unclear', read.target);
  }
  // Fold overlapping prompts together so the bot gives one consistent answer.
  schedule(q, now, data) {
    const mind = personality(q);
    const delay = 1250 + (1 - mind.initiative) * 1150 + Math.random() * 1500;
    this.replies.push({ id: q.id, at: now + delay, ...data });
    this.replies.sort((a, b) => a.at - b.at);
  }
  queueReply(q, now, denies, checks = false, from = denies) {
    if (!q.bot || q.revealed) return;
    const pending = this.replies.find((r) => r.id === q.id && r.challenge === undefined);
    if (pending) {
      delete pending.counter;
      if (pending.topic && !pending.pack) delete pending.topic;
      pending.denies ??= denies;
      pending.checks ||= checks;
      pending.from = denies ?? pending.from;
    } else this.schedule(q, now, { denies, checks, from });
  }
  // No hidden roles or private chat are used to estimate public pressure.
  discussion() {
    return this.logs.filter((e) => e.seq > this.daySeq && e.to === null && Number.isInteger(e.by));
  }
  shouldClaim(q, now) {
    if (q.claims || q.injured) return true;
    const calls = this.discussion().filter(
      (e) => e.target === q.id && ['ask', 'askCheck', 'accuse', 'lean', 'distrust'].includes(e.type),
    );
    const voices = new Set(calls.map((e) => e.by)).size;
    const late = now - this.started > (this.ends - this.started) * 0.57;
    const threatened = calls.some((e) => ['accuse', 'lean', 'distrust'].includes(e.type));
    const cautious =
      personality(q).caution > 0.55 || ['guard', 'bodyguard', 'medium', 'oracle', 'bell'].includes(q.role);
    if (this.round === 1) return (voices >= 2 && threatened) || (late && voices >= (cautious ? 3 : 2));
    return voices >= 2 || (voices && (late || !cautious || this.living.length <= 6));
  }
  hasLead(p) {
    const clue = p.info.at(-1);
    return (
      p.side === 'village' &&
      clue?.round === this.round &&
      (clue.type === 'suspects' ||
        (this.players[clue.target]?.alive &&
          !this.players[clue.target].revealed &&
          (clue.aura === 'evil' || (clue.type === 'read' && clue.side !== 'village'))))
    );
  }
  cover(p) {
    if (p.claims) return p.claims;
    if (p.side === 'village') return p.role;
    // Keep an established cover, prefer a plausible unclaimed seat for a fresh bluff.
    const available = this.roster.filter(
      (role) =>
        team(role) === 'village' &&
        role !== 'bell' &&
        this.players.filter((q) => (q.revealed || !q.alive ? q.role === role : q.claims === role)).length <
          this.roster.filter((r) => r === role).length,
    );
    if (available.includes(p.bluff) || !available.length) return p.bluff;
    return pick(available);
  }
  reply(now) {
    const next = this.replies.shift();
    const { id, denies, checks, challenge, from } = next;
    if (next.topic) return this.answerPrompt(this.players[id], next, now);
    const q = this.players[id];
    if (next.counter !== undefined) {
      if (
        q.alive &&
        !q.claims &&
        this.players[next.counter].alive &&
        this.players[next.counter].claims === q.role
      )
        this.claim(q, q.role, next.counter);
      return;
    }
    if (challenge !== undefined) {
      const speaker = this.players[challenge];
      if (!speaker.reported && !speaker.revealed && speaker.alive && q.alive && !speaker.bot)
        this.question(q, speaker, now, undefined, true);
      return;
    }
    if (!q.bot || q.revealed || !q.alive) return;
    const hostile = Number.isInteger(denies);
    const actionable = this.hasLead(q) && now >= (q.speakAt ?? this.started + this.timings.day * 160);
    if (checks && q.claims === 'detective') {
      const pair = this.discussion().findLast((e) => e.by === q.id && e.type === 'compare');
      if (pair) return this.respond(q, 'pairRepeat', pair.target, pair.other, { same: pair.same });
    }
    if (this.phase === 'vote') {
      if (checks && q.lastReport) return this.log('recap', q.lastReport);
      if (q.claims) return this.log('repeat', { by: id, role: q.claims });
      return this.log('hold', { by: id, target: from });
    }
    if (checks && informer(q) && !q.claims && q.info.at(-1)?.round === this.round && !q.reported)
      return this.shareOpening(q, now, true);
    if (checks && q.lastReport) {
      this.log('recap', q.lastReport);
      return;
    }
    if (
      hostile &&
      this.round === 1 &&
      !q.claims &&
      this.players[denies]?.bot &&
      !this.shouldClaim(q, now) &&
      Math.random() < 0.8
    ) {
      this.log('pushBack', { by: id, target: denies });
      return;
    }
    if (!hostile && !this.shouldClaim(q, now) && !actionable) {
      const challenged = this.discussion().some(
        (e) => e.type === 'accuse' && e.by === from && e.target === id,
      );
      const kind = challenged ? 'pushBack' : 'hold';
      if (!this.discussion().some((e) => e.by === id && e.type === kind))
        this.log(kind, { by: id, target: from });
      else if (!q.askedCheckBy) {
        q.askedCheckBy = true;
        this.log('why', { by: id, target: from });
      }
      return;
    }
    if ((hostile || q.suspicion[q.id] >= 1) && this.revealMayor(q)) return;
    const claim = this.cover(q);
    if (checks) {
      if (this.answerCheck(q, claim, now)) return;
      this.log('noCheck', { by: q.id, role: claim, denies });
      this.claim(q, claim, denies, { combined: true });
      return;
    }
    if (q.claims) this.log('repeat', { by: q.id, role: q.claims, denies });
    else this.claim(q, claim, denies);
  }
  answerCheck(q, claim, now) {
    if (
      claim === 'detective' &&
      q.role === 'detective' &&
      !q.reported &&
      q.info.at(-1)?.type === 'comparison'
    )
      return this.announcePair(q, q.info.at(-1));
    if (q.lastReport) {
      this.log('recap', q.lastReport);
      return true;
    }
    const clue = q.info.at(-1);
    if (q.role === 'tracker' && claim === q.role && clue?.round === this.round && clue.type === 'noLead') {
      this.log('noCheck', { by: q.id, role: claim, target: clue.target });
      this.claim(q, claim, undefined, { combined: true });
      return true;
    }
    if (q.role === 'tracker' && claim === q.role && clue?.type === 'suspects' && clue.round === this.round) {
      this.claim(q, claim);
      this.shareSuspects(q, clue);
      return true;
    }
    if (!['oracle', 'aura'].includes(claim)) return false;
    if (q.role === claim) {
      if (!clue || clue.round !== this.round) return false;
      if (!this.players[clue.target].alive || this.players[clue.target].revealed) {
        this.claim(q, claim);
        this.log('checkedOut', { by: q.id, target: clue.target });
        return true;
      }
      const side = clue.side || { good: 'village', evil: 'pack', unknown: 'unknown' }[clue.aura];
      return this.report(q, clue.target, side, now, { claim, finding: clue.role });
    }
    // A false Seer invents a check using public behaviour, never a pack-only clue.
    const options = this.living.filter(
      (t) => t !== q && !t.revealed && !(q.side === 'pack' && t.side === 'pack'),
    );
    const target = options.sort((a, b) => q.suspicion[b.id] - q.suspicion[a.id])[0];
    if (!target) return false;
    const earlier = this.reports.find((r) => r.by === q.id && r.target === target.id);
    return this.report(q, target.id, earlier?.side || 'pack', now, { claim, finding: earlier?.finding });
  }
  act(id, msg, now = Date.now()) {
    const p = this.players[id];
    if (this.winner || this.settling || !p || p.bot || !msg || msg.turn !== this.turn) return false;
    const q = this.players[msg.target];
    if (
      msg.kind === 'say' &&
      (!p.alive || (this.phase === 'night' && p.role === 'medium')) &&
      typeof msg.text === 'string'
    ) {
      const text = chatText(msg.text);
      if (!text) return false;
      // Capture recipients now. Newly eliminated players cannot read past private conversations.
      this.log(
        'spirit',
        { text, medium: p.alive },
        this.players
          .filter((a) => !a.alive || (this.phase === 'night' && a.role === 'medium'))
          .map((a) => a.id),
      );
      return true;
    }
    if (!p.alive) return false;
    if (msg.kind === 'reveal') return this.revealMayor(p);
    if (
      msg.kind === 'pardon' &&
      p.role === 'flower' &&
      !p.spent &&
      this.phase !== 'night' &&
      Number.isInteger(msg.target) &&
      q?.alive
    ) {
      p.pardon = p.pardon === q.id ? null : q.id;
      return true;
    }
    if (msg.kind === 'eclipse') return this.eclipse(p);
    if (['shoot', 'poison'].includes(msg.kind))
      return Number.isInteger(msg.target) && this.strikeNow(p, q, msg.kind, now);
    if (
      this.phase === 'night' &&
      msg.kind === 'ignite' &&
      p.role === 'arsonist' &&
      this.marks.some((id) => this.players[id].alive)
    ) {
      p.igniting = !p.igniting;
      p.dousing = [];
      return true;
    }
    if (
      this.phase === 'night' &&
      msg.kind === 'resign' &&
      p.role === 'wolfseer' &&
      !p.resigned &&
      !p.checked
    ) {
      this.resign(p);
      return true;
    }
    if (
      msg.kind === 'tag' &&
      ['junior', 'loud'].includes(p.role) &&
      q?.alive &&
      q !== p &&
      Number.isInteger(msg.target)
    ) {
      if (p.role === 'junior' && q.side === 'pack') return false;
      p.tag = p.tag === q.id ? null : q.id;
      return true;
    }
    if (msg.kind === 'pick' && this.phase !== 'day' && this.targets(p).includes(msg.target)) {
      if (this.phase === 'night' && ['detective', 'tracker'].includes(p.role)) {
        if (p.pair.includes(q.id)) p.pair = p.pair.filter((i) => i !== q.id);
        else if (p.role === 'detective' && p.pair.length) return this.compare(p, p.pair[0], q.id);
        else p.pair.push(q.id);
        return true;
      }
      if (this.phase === 'night' && p.role === 'arsonist') {
        p.dousing = p.dousing.includes(msg.target)
          ? p.dousing.filter((id) => id !== msg.target)
          : [...p.dousing, msg.target];
        return true;
      }
      p.choice = p.choice === msg.target ? null : msg.target;
      if (this.phase === 'night' && investigator(p)) return this.inspect(p);
      return true;
    }
    if (msg.kind === 'say' && typeof msg.text === 'string') {
      const text = chatText(msg.text);
      if (msg.whisper) {
        if (p.role !== 'alpha' || this.phase === 'night' || !text) return false;
        this.log('whisper', { by: p.id, text }, 'pack');
        return true;
      }
      if (!text || (this.phase === 'night' && p.side !== 'pack')) return false;
      if (this.phase !== 'night') {
        const intent = parseChat(text, this.players);
        // Keep questions open during voting without resetting the daily claim limit.
        if (
          intent &&
          (this.phase === 'day' || ['ask', 'askCheck'].includes(intent.kind)) &&
          this.statement(p, intent, now, text)
        )
          return true;
      }
      this.log('say', { by: id, text }, this.phase === 'night' ? 'pack' : null);
      this.listen(p, text, now);
      return true;
    }
    if (this.phase !== 'day') return false;
    return this.statement(p, msg, now);
  }
  // Text and shortcuts share validation. Unrecognised conversation remains ordinary chat.
  statement(p, msg, now, text) {
    const { kind, target, role, finding } = msg;
    if (kind === 'compare') return this.announcePair(p, msg, text);
    if (kind === 'claim') {
      if (p.declared || p.revealed || !this.roster.includes(role)) return false;
      if (p.claims === role) this.log('repeat', { by: p.id, role, text });
      else this.claim(p, role, undefined, { text });
      p.declared = true;
      if (!p.reported && ['oracle', 'aura', 'detective'].includes(role)) {
        // A witness who already posted a result can now challenge an impostor openly.
        const rival = this.living.find(
          (a) => a.bot && a.role === role && !a.revealed && a.lastReport && !a.claims,
        );
        if (rival) {
          this.schedule(rival, now, { counter: p.id });
          return true;
        }
        const curious = this.living
          .filter((q) => q.bot && !q.revealed)
          .sort((a, b) => personality(b).curiosity - personality(a).curiosity)[0];
        if (curious) this.schedule(curious, now, { challenge: p.id });
      }
      return true;
    }
    if (!this.targets(p).includes(target)) return false;
    const q = this.players[target];
    if (kind === 'ask' || kind === 'askCheck') return this.question(p, q, now, text, kind === 'askCheck');
    if (kind === 'report') {
      if (
        role !== undefined &&
        (!this.roster.includes(role) || p.revealed || (p.declared && role !== p.claims))
      )
        return false;
      if (
        finding !== undefined &&
        (!this.roster.includes(finding) || (msg.side !== undefined && team(finding) !== msg.side))
      )
        return false;
      return this.report(p, target, finding ? team(finding) : msg.side, now, { claim: role, finding, text });
    }
    if (kind === 'accuse' && !p.accused) {
      p.accused = true;
      this.log('accuse', { by: p.id, target, text });
      this.doubt(target, 2);
      this.queueReply(q, now, undefined, false, p.id);
      return true;
    }
    return false;
  }
  // A report is an allegation. It never writes to the subject's role or anyone's clues.
  report(p, target, side, now = Date.now(), { claim, finding, text } = {}) {
    const q = this.players[target];
    if (
      p.reported ||
      q.revealed ||
      !(side === 'unknown' ? this.roster.includes('aura') : activeTeams(this.roster).includes(side))
    )
      return false;
    const entry = { by: p.id, target, side };
    if (finding) entry.finding = finding;
    if (claim) entry.claim = claim;
    this.log('report', text ? { ...entry, text } : entry);
    if (claim) {
      this.claim(p, claim, undefined, { combined: true });
      p.declared = true;
    }
    p.reported = true;
    p.lastReport = entry;
    if (side === 'unknown') return true;
    const earlier = this.reports.find((r) => r.by === p.id && r.target === target);
    if (earlier) {
      // Narrowing a team to a role is consistent, but earns no extra influence.
      if (earlier.side === side && (!finding || !earlier.finding || earlier.finding === finding)) {
        if (finding) earlier.finding = finding;
        return true;
      }
      this.log('revised', { target: p.id, visit: target, side: earlier.side, finding: earlier.finding });
      this.doubt(p.id, 3);
      this.reports.splice(this.reports.indexOf(earlier), 1);
    }
    this.reports.push({ ...entry });
    if (
      side !== 'village' ||
      (finding && finding !== (q.claims || (q.side === 'village' ? q.role : q.bluff)))
    )
      this.queueReply(q, now, p.id);
    for (const observer of this.living) {
      if (observer === p) continue;
      const known = knownSide(observer, q);
      const exact = finding && knownRole(observer, q);
      if ((known && known !== side) || (exact && exact !== finding)) {
        observer.suspicion[p.id] += 4;
        if (observer !== q) continue;
      }
      const credibility = Math.max(0.25, Math.min(1.5, 1 - observer.suspicion[p.id] / 6));
      observer.suspicion[target] += (side === 'village' ? -2 : 4) * credibility * observer.trust;
    }
    return true;
  }
  settleReports(p) {
    for (const report of this.reports.filter((r) => r.target === p.id)) {
      const accurate = report.finding ? report.finding === p.role : report.side === p.side;
      this.doubt(report.by, accurate ? -2.5 : 6);
      this.log(accurate ? 'supported' : 'refuted', { target: report.by, visit: p.id });
    }
    this.reports = this.reports.filter((r) => r.target !== p.id);
  }
  // Bots use their own observations, public accusations and their known allies.
  choose(p, ids) {
    const mind = personality(p);
    if (this.phase !== 'night' && p.role === 'headhunter' && ids.includes(p.contract)) return p.contract;
    let max = -Infinity,
      result = null;
    const living = this.living;
    for (const id of ids) {
      const q = this.players[id];
      let score = Math.random() * (2.2 + mind.caution);
      const known = p.info.find((e) => e.type === 'read' && e.target === id);
      const impression = p.info.find((e) => e.type === 'aura' && e.target === id);
      const observed = q.revealed ? q.role : known?.role;
      if (this.phase === 'night') {
        if (p.request?.target === id && p.request.round === this.round && p.suspicion[p.request.from] < 2)
          score += 2.8;
        if (hunter(p)) {
          if (killers.includes(observed)) continue;
          if (living.some((w) => hunter(w) && w.choice === id)) score += 1.2 + 2.6 * mind.conformity;
          // An exposed Seer often attracts protection. Scout for the Doctor and the
          // solo rival instead of repeatedly hitting the same protected seat.
          const priority = {
            oracle: 3,
            detective: 2,
            witch: 3,
            gunner: 2,
            beast: -2,
            medium: 4,
            guard: 6,
            bodyguard: 2,
            aura: 2,
            tracker: 1,
            bell: 1,
            briar: -3,
            loud: -2,
          };
          score += known ? priority[known.role] || 0 : (priority[q.claims] || 0) * 0.46;
          if (this.reports.some((r) => r.by === id && r.side === 'pack')) score -= 1.4 * mind.caution;
          if (this.repulsed === id) score -= 6;
          if (q.revealed) score += 0.7;
        } else if (investigator(p) || p.role === 'detective') {
          if (q.revealed || known || impression) score -= 20;
          score += Math.min(3, Math.max(0, p.suspicion[id]));
          if (q.claims) score += mind.curiosity * 1.7;
        } else if (p.role === 'medium') {
          score += { oracle: 8, aura: 5, bell: 4, guard: 4, tracker: 2 }[q.role] || 0;
        } else if (p.role === 'loud') {
          score += Math.min(3, p.suspicion[id]) - (q.revealed ? 10 : 0);
        } else if (killers.includes(p.role)) {
          if (q.revealed) score += 1.4;
          if (['oracle', 'aura', 'medium', 'detective'].includes(q.claims)) score += 1.2;
          if (id === p.last) score -= 2;
          if (p.role === 'arsonist') score -= Math.max(0, p.suspicion[id]) * 0.25;
        } else {
          if (['oracle', 'aura', 'detective'].includes(q.claims)) score += 2.4;
          if (q.revealed) score += 1.5;
          score -= Math.min(3, p.suspicion[id] * 0.55);
          if (p.last === id) score -= mind.curiosity;
        }
      } else {
        if (observed === 'fool') continue;
        if (
          p.side === 'village' &&
          ((observed && team(observed) === 'village') || impression?.aura === 'good')
        )
          continue;
        if ((p.side === 'pack' && q.side === 'pack') || (p.role === 'twin' && q.role === 'twin')) continue;
        if (
          p.side === 'village' &&
          (team(observed) === 'pack' || killers.includes(observed) || impression?.aura === 'evil')
        )
          return id;
        score += p.suspicion[id];
        if (p.role === 'fool' && this.phase === 'vote') score -= 2 * p.suspicion[id];
        if (p.allied && q.revealed && team(q.role) === 'village') score += 3;
        if (p.side === 'pack') {
          if (known?.role === 'oracle' || q.claims === 'oracle') score += 1.6;
          if (killers.includes(observed)) score += 6;
          if (q.revealed) score -= 2;
        }
        if (this.phase === 'vote' && !this.hidden) {
          const support = living.filter((v) => v !== p && v.choice === id);
          score += Math.min(4, support.length) * (0.32 + mind.conformity * 0.88);
          if (p.side === 'pack' && support.some((v) => v.side === 'pack')) score += 2;
        }
      }
      if (score > max) {
        result = id;
        max = score;
      }
    }
    return result;
  }
  finalizeVotes() {
    if (this.reconsidered) return;
    const voters = shuffled(this.living.filter((p) => p.bot));
    for (const p of voters) if (p.choice === null) p.choice = this.ballot(p);
    if (this.hidden) {
      this.reconsidered = true;
      return;
    }
    // Late voters can compromise between visible leaders, never against a known ally.
    const counts = new Map();
    for (const v of this.living)
      if (v.choice !== null)
        counts.set(v.choice, (counts.get(v.choice) || 0) + voteWeight(v.role, 'vote', v.mandate));
    const leaders = [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([id]) => id);
    for (const p of voters) {
      const mind = personality(p);
      if (
        p.choice === null ||
        p.contract === p.choice ||
        leaders.includes(p.choice) ||
        Math.random() > 0.45 + mind.conformity * 0.55
      )
        continue;
      if (
        p.side === 'village' &&
        p.info.some((e) => e.target === p.choice && (e.type === 'read' || e.aura === 'evil'))
      )
        continue;
      const alternative = this.choose(
        p,
        leaders.filter((id) => p.id !== id),
      );
      if (alternative !== null) p.choice = alternative;
    }
    this.reconsidered = true;
  }
  shareSuspects(p, clue) {
    this.log('suspects', { ...clue, by: p.id });
    if (!p.sharedSuspects) for (const id of clue.suspects) this.doubt(id, 1.35);
    p.sharedSuspects = true;
  }
  speak(p, now) {
    if (
      p.reported ||
      p.sharedSuspects ||
      this.replies.some((r) => r.id === p.id && r.challenge === undefined)
    )
      return;
    const history = this.discussion();
    const progress = (now - this.started) / (this.ends - this.started);
    const mind = personality(p);
    if (this.round === 1) return this.opening(p, now, history);
    const lead = this.hasLead(p);
    const subjects = history.filter((e) =>
      ['ask', 'askCheck', 'check', 'accuse', 'lean', 'distrust', 'report'].includes(e.type),
    );
    const mentioned = (id) => subjects.filter((e) => e.target === id).length;
    if (!lead && history.some((e) => e.by === p.id && e.type !== 'say')) return;
    if (!lead && history.length === 0 && mind.curiosity > 0.6) {
      this.log('lead', { by: p.id });
      return;
    }
    const target = this.choose(p, this.targets(p));
    if (target === null) return;
    const info = p.info.at(-1);
    if (p.role === 'detective' && info?.type === 'comparison' && info.round === this.round && !p.revealed) {
      this.announcePair(p, info);
      return;
    }
    if (p.role === 'fool' && !p.revealed && !p.claims) {
      // A late counterclaim can draw a vote. Don't open every game with a fake Seer.
      const rival = this.living.find((q) => q !== p && q.claims && q.claims !== 'twin');
      if (rival && Math.random() < 0.35 + mind.bluff * 0.5) this.claim(p, rival.claims);
      else this.log('lean', { by: p.id, target });
      return;
    }
    if (p.role === 'headhunter' && p.contract !== null) {
      if (!p.claims && !p.revealed && Math.random() < 0.12) {
        this.claim(p, 'oracle');
        this.report(p, target, 'pack', now);
      } else {
        this.log('accuse', { by: p.id, target });
        this.doubt(target, 0.6);
      }
      return;
    }
    if (p.side === 'pack') {
      const rival = p.info.find((e) => killers.includes(e.role) && this.players[e.target].alive);
      if (
        rival &&
        !mentioned(rival.target) &&
        !this.reports.some((r) => r.target === rival.target && r.side === 'solo')
      ) {
        this.log('accuse', { by: p.id, target: rival.target });
        this.doubt(rival.target, 1.1);
        return;
      }
    }
    if (p.side === 'village' && info && info.round === this.round && this.players[info.target].alive) {
      if (info.type === 'read' && info.role === 'fool') {
        this.log('foolWarning', { by: p.id, target: info.target });
        this.doubt(info.target, -3);
        return;
      }
      if ((info.side === 'village' || info.aura === 'good') && p.suspicion[info.target] >= 2) {
        this.log('defend', { by: p.id, target: info.target });
        this.doubt(info.target, -1.5);
        return;
      }
      if (info.type === 'read' && info.side !== 'village') {
        this.report(p, info.target, info.side, now, { claim: p.role, finding: info.role });
        return;
      }
      if (info.type === 'aura' && info.aura === 'evil') {
        this.report(p, info.target, 'pack', now, { claim: p.role });
        return;
      }
    }
    if (info?.type === 'suspects' && info.round === this.round) {
      this.claim(p, p.role);
      this.shareSuspects(p, info);
      return;
    }
    if (
      p.side === 'pack' &&
      !this.players[target].revealed &&
      !p.claims &&
      this.round >= 2 &&
      Math.random() < personality(p).bluff * 0.38
    ) {
      this.report(p, target, 'pack', now, { claim: 'oracle' });
      return;
    }
    if (!p.claims && !p.revealed && this.shouldClaim(p, now) && p.suspicion[p.id] >= 1.6) {
      if (this.revealMayor(p)) return;
      this.claim(p, this.cover(p));
      return;
    }
    if (
      this.lastVote?.voters.includes(target) &&
      !this.lastVote.mentioned &&
      this.players[this.lastVote.out].side === 'village'
    ) {
      this.lastVote.mentioned = true;
      this.log('remember', { by: p.id, target, visit: this.lastVote.out });
      return;
    }
    const q = this.players[target];
    const mentions = mentioned(target);
    // Don't turn a hunch into an endless chain of identical accusations.
    if (
      mentions >= 3 &&
      progress > 0.67 &&
      !history.some((e) => e.type === 'secondLook') &&
      mind.caution > 0.5
    ) {
      this.log('secondLook', { by: p.id, target });
      return;
    }
    if (mentions >= 3 || (history.length && !mentions && Math.random() < mind.caution * 0.65)) return;
    if (q.claims) {
      if (
        ['oracle', 'aura', 'tracker', 'detective'].includes(q.claims) &&
        !q.reported &&
        !q.sharedSuspects &&
        !history.some((e) => e.type === 'askCheck' && e.target === target)
      )
        return this.question(p, q, now, undefined, true);
      if (history.some((e) => e.type === 'distrust' && e.target === target) || p.suspicion[target] < 1)
        return;
      this.log('distrust', { by: p.id, target, role: q.claims });
      return;
    }
    if (
      !q.revealed &&
      Math.random() < mind.curiosity * 0.78 &&
      !history.some((e) => e.type === 'ask' && e.target === target)
    )
      return this.question(p, q, now);
    const kind = pick(['accuse', 'lean', 'check']);
    if (
      history.some((e) => e.type === kind && e.target === target) ||
      (kind === 'check' && history.filter((e) => e.type === 'check').length >= 2)
    )
      return;
    this.log(kind, { by: p.id, target });
    if (kind !== 'check' && !mentions) this.doubt(target, 0.5);
  }
  ballot(p) {
    const choice = this.choose(p, this.targets(p));
    if (this.round !== 1 || p.side !== 'village' || choice === null) return choice;
    // With no leads a cautious villager may sit out the opening vote.
    const suspect = this.players[choice];
    if (knownSide(p, suspect) || p.suspicion[choice] >= 1.1) return choice;
    const support = this.hidden ? 0 : this.living.filter((v) => v.choice === choice).length;
    const mind = personality(p);
    return mind.caution > 0.35 + Math.min(3, support) * mind.conformity * 0.16 ? null : choice;
  }
  tick(now = Date.now()) {
    if (this.winner) return false;
    if (now >= this.ends) {
      this.advance(now);
      return true;
    }
    if (this.settling) return false;
    if (this.specialAt !== null && now >= this.specialAt && this.ends - now > 1400) {
      const serial = this.serial;
      this.botPowers(now);
      if (this.serial !== serial) return true;
    }
    if (this.phase === 'vote' && now >= this.ends - 1400) {
      this.finalizeVotes();
      this.settling = true;
      return true;
    }
    if (
      this.phase === 'vote' &&
      !this.reconsidered &&
      now >= this.ends - Math.min(5200, this.timings.vote * 200)
    ) {
      this.finalizeVotes();
      return true;
    }
    if (this.replies[0]?.at <= now) {
      this.reply(now);
      if (this.phase === 'day') this.talkAt = Math.max(this.talkAt, now + 1150);
      return true;
    }
    if (this.phase === 'night' && now >= this.talkAt && this.talkers.length) {
      const wolf = this.talkers.pop();
      if (wolf.checked || this.replies.some((r) => r.id === wolf.id && r.topic === 'check')) return false;
      wolf.choice = this.choose(wolf, this.targets(wolf));
      if (investigator(wolf)) this.inspect(wolf);
      else if (wolf.choice !== null) this.log('hunt', { by: wolf.id, target: wolf.choice }, 'pack');
      this.talkAt = now + Math.min(3500, this.timings.night * 155);
      return true;
    }
    if (this.phase === 'vote' && now >= this.talkAt && this.talkers.length) {
      const voter = this.talkers.pop();
      voter.choice = this.ballot(voter);
      this.talkAt =
        now +
        Math.min(820 + Math.random() * 330, ((this.ends - now) * 0.72) / Math.max(1, this.talkers.length));
      return true;
    }
    if (this.phase !== 'day') return false;
    while (now >= this.talkAt && this.talkers.length && (this.talkers.at(-1).speakAt ?? 0) <= now) {
      const serial = this.serial;
      this.speak(this.talkers.pop(), now);
      if (this.serial !== serial) {
        this.talkAt = now + Math.min(1, this.timings.day / 60) * (1850 + Math.random() * 2400);
        return true;
      }
    }
    return false;
  }
  night() {
    const living = this.living;
    const picks = (role) => living.filter((p) => p.role === role && p.choice !== null);
    const doctor = picks('guard')[0],
      witch = picks('witch')[0];
    const wolves = living.filter((w) => hunter(w) && w.choice !== null);
    const prey = tally(
      wolves.flatMap((w) => Array(voteWeight(w.role, 'night')).fill(w.choice)),
      'pack',
    );
    const attacker = ['wolf', 'junior', 'shadow', 'alpha', 'wolfseer']
      .map((role) => living.find((w) => w.role === role))
      .find(Boolean);
    const target = this.players[prey];
    const assassin = picks('killer')[0];
    const fire = living.find((p) => p.role === 'arsonist');
    const medium = picks('medium')[0];
    for (const p of picks('loud')) p.tag = p.choice;
    const casualties = new Map();
    const eliminate = (victim, by) => {
      if (!victim.alive) return;
      casualties.set(victim.id, by);
      this.remove(victim, by.side === 'pack' ? 'pack' : by.role);
    };
    // Both sides commit before resolution. A player can only be eliminated once.
    const strike = (victim, by) => {
      if (!victim?.alive) return;
      if (by.side === 'pack' && killers.includes(victim.role)) return;
      const trapper = living.find(
        (a) => a.role === 'beast' && a.alive && a.trap === victim.id && a.choice === null,
      );
      if (trapper) {
        trapper.trap = null;
        this.log('snared', { target: victim.id }, trapper.id);
        if (by.side === 'pack') this.remove(by, 'trap');
        return;
      }
      if (doctor?.choice === victim.id) {
        if (!doctor.info.some((e) => e.type === 'protected' && e.round === this.round))
          this.clue(doctor, { type: 'protected', target: victim.id });
        return;
      }
      if (witch?.choice === victim.id) {
        if (!witch.spent) this.clue(witch, { type: 'protected', target: victim.id });
        witch.spent = true;
        return;
      }
      const shields = living.filter((p) => p.alive && (p === victim || p.choice === victim.id));
      const tough = shields.find((p) => p.role === 'briar');
      const body = shields.find((p) => p.role === 'bodyguard');
      if (body) {
        if (body.spent) eliminate(body, by);
        else {
          body.spent = true;
          this.log('saved', {}, body.id);
        }
      } else if (tough && !tough.injured) {
        tough.injured = true;
        this.clue(tough, { type: 'read', target: by.id, side: by.side, role: by.role });
        this.clue(by, { type: 'read', target: tough.id, side: 'village', role: tough.role });
        this.log('injured', {}, tough.id);
      } else eliminate(victim, by);
    };
    const sameTarget = assassin && assassin.choice === prey;
    if (sameTarget) strike(target, assassin);
    strike(target, attacker);
    if (assassin && !sameTarget) strike(this.players[assassin.choice], assassin);
    this.repulsed = target?.alive ? prey : null;
    if (fire?.igniting) {
      for (const id of this.marks) eliminate(this.players[id], fire);
      this.marks = [];
    } else if (fire?.alive) {
      this.marks.push(...fire.dousing);
    }
    for (const trapper of living.filter((p) => p.role === 'beast' && p.alive)) {
      if (trapper.choice !== null) trapper.trap = trapper.choice;
      if (!this.players[trapper.trap]?.alive) trapper.trap = null;
    }
    if (!casualties.size && living.every((p) => p.alive)) this.log('quiet');
    for (const p of living.filter((p) => p.role === 'tracker')) {
      // Keep actionable leads after empty watches for the day's questions.
      for (const watched of [...p.pair].sort(
        (a, b) => Number(casualties.has(a)) - Number(casualties.has(b)),
      )) {
        const by = casualties.get(watched);
        if (by) {
          const other = pick(this.living.filter((a) => a !== by && a !== p));
          const suspects = shuffled(other ? [other.id, by.id] : [by.id]);
          this.clue(p, { type: 'suspects', target: watched, suspects });
          for (const id of suspects) p.suspicion[id] += 2;
        } else this.clue(p, { type: 'noLead', target: watched });
      }
    }
    if (medium?.alive && !medium.spent) {
      const restored = this.players[medium.choice];
      if (!restored.alive && restored.side === 'village') {
        restored.alive = true;
        restored.revealed = true;
        restored.injured = false;
        restored.claims = null;
        medium.spent = true;
        this.log('revived', { target: restored.id, role: restored.role });
      }
    }
    for (const p of living) p.last = p.choice;
  }
  remove(p, cause) {
    if (!p.alive) return;
    p.alive = false;
    this.log('out', { target: p.id, role: p.role, cause });
    this.settleReports(p);
    const tagged = this.players[p.tag];
    if (tagged?.alive) {
      if (p.role === 'loud') {
        tagged.revealed = true;
        tagged.claims = null;
        this.log('confirmed', { target: tagged.id, role: tagged.role });
        this.settleReports(tagged);
      }
      if (p.role === 'junior') {
        this.log('linked', { target: tagged.id });
        this.remove(tagged, 'junior');
      }
    }
    p.tag = null;
  }
  vote() {
    const ballots = [];
    for (const p of this.living) {
      if (p.choice === null) continue;
      ballots.push(p.choice);
      if (voteWeight(p.role, 'vote', p.mandate, this.hidden) === 2) ballots.push(p.choice);
    }
    const leader = tally(ballots);
    const required = Math.max(1, Math.floor(this.living.length / 2));
    const id = leader !== null && ballots.filter((i) => i === leader).length >= required ? leader : null;
    const flower = this.living.find((p) => p.role === 'flower' && !p.spent);
    if (
      flower?.bot &&
      !this.hidden &&
      id !== null &&
      (id === flower.id ||
        (this.players[id].revealed && this.players[id].side === 'village') ||
        this.discussion().some((e) => e.type === 'foolWarning' && e.target === id))
    )
      flower.pardon = id;
    const saved = id !== null && flower?.pardon === id;
    this.lastVote =
      id === null || saved
        ? null
        : { out: id, voters: this.hidden ? [] : this.living.filter((p) => p.choice === id).map((p) => p.id) };
    this.log(
      'results',
      this.hidden
        ? { hidden: true, ballots: [] }
        : {
            mayor: this.living.find((p) => p.mandate)?.id,
            ballots: this.living.filter((p) => p.choice !== null).map((p) => [p.id, p.choice]),
          },
    );
    if (saved) {
      flower.spent = true;
      this.log('pardoned', { target: id });
    } else if (id === null) this.log(leader === null ? 'tie' : 'shortfall', { required });
    else {
      const out = this.players[id];
      this.remove(out, 'vote');
      for (const voter of this.living) {
        if (!this.hidden && voter.choice === id) this.doubt(voter.id, out.side === 'village' ? 0.55 : -0.75);
      }
    }
    for (const p of this.living.filter((a) => a.injured)) {
      this.log('wounds', { target: p.id });
      this.remove(p, 'wound');
    }
  }
  outcome(afterVote = true) {
    const living = this.living,
      wolves = living.filter((p) => p.side === 'pack').length;
    if (afterVote && this.phase === 'vote' && this.lastVote) {
      const out = this.players[this.lastVote.out];
      if (out.role === 'fool') return 'fool';
      if (this.contractor?.alive && this.contractor.contract === out.id) return 'headhunter';
    }
    if (!living.length) return 'draw';
    const killer = living.find((p) => killers.includes(p.role));
    if (killer && living.length <= 2) return killer.role;
    if (!killer && !wolves) return living.some((p) => p.side === 'village') ? 'village' : 'draw';
    if (!killer && wolves * 2 >= living.length) return 'pack';
    if (afterVote && this.round >= 10 && this.phase === 'vote') return 'draw';
    return null;
  }
  advance(now = Date.now()) {
    if (this.winner) return;
    if (this.phase === 'day') {
      // Ensure the last actionable result survives a throttled host tab.
      for (const p of this.talkers) {
        if (this.hasLead(p)) this.speak(p, now);
      }
      while (this.replies.length) this.reply(now);
      this.enter('vote', now);
      return;
    }
    if (this.phase === 'night') {
      // Resolve scouts before any remaining pack ballots if the host tab was throttled.
      for (const p of this.living.filter((p) => p.bot && investigator(p) && !p.checked)) {
        p.choice = this.choose(p, this.targets(p));
        this.inspect(p);
      }
      for (const p of this.living.filter((p) => p.bot && p.choice === null && !p.checked)) {
        if (p.role === 'beast') {
          if (p.trap == null) p.choice = this.round === 1 ? p.id : this.choose(p, this.targets(p));
          continue;
        }
        if (['tracker', 'detective'].includes(p.role)) {
          const options = this.targets(p);
          if (p.role === 'tracker') {
            while (p.pair.length < 2) {
              const id = this.choose(
                p,
                options.filter((i) => !p.pair.includes(i)),
              );
              if (id === null) break;
              p.pair.push(id);
            }
          } else {
            const a = p.pair[0] ?? pick(options.filter((i) => this.players[i].revealed)) ?? pick(options);
            const b = this.choose(
              p,
              options.filter((i) => i !== a),
            );
            if (b !== null) this.compare(p, a, b);
          }
          continue;
        }
        if (p.role !== 'arsonist') {
          p.choice = this.choose(p, this.targets(p));
          continue;
        }
        const count = this.marks.filter((id) => this.players[id].alive).length;
        if (
          !p.dousing.length &&
          count &&
          (count >= 3 ||
            this.living.length <= count + 2 ||
            (count >= 2 && p.suspicion[p.id] > 1.5) ||
            this.round === 10)
        )
          p.igniting = true;
        while (!p.igniting && p.dousing.length < 2) {
          const next = this.choose(
            p,
            this.targets(p).filter((id) => !p.dousing.includes(id)),
          );
          if (next === null) break;
          p.dousing.push(next);
        }
      }
      this.night();
    } else {
      this.finalizeVotes();
      this.vote();
    }
    this.winner = this.outcome();
    if (this.winner !== 'headhunter') this.updateContract();
    if (this.winner) {
      this.enter('end', now);
      return;
    }
    if (this.phase === 'vote') this.round++;
    this.enter(this.phase === 'night' ? 'day' : 'night', now);
  }
}
