// The host owns the deck, private clues and bot decisions. Only view() goes over the wire.
export const roles = [
  'oracle',
  'guard',
  'guard',
  'tracker',
  'tracker',
  'twin',
  'twin',
  'bell',
  'bell',
  'briar',
  'briar',
  'alpha',
  'wolf',
  'wolf',
  'wolf',
  'thief',
];
export const team = (role) =>
  ['wolf', 'alpha'].includes(role) ? 'pack' : role === 'thief' ? 'solo' : 'village';
export const phases = { night: 40, day: 60, vote: 25 };
const names =
  'Mira Ash Cedar Rue Bram Lumi Sage Pip Nova Theo Iris Juniper Otis Finn Wren Milo Robin Nox Ada Sol'.split(
    ' ',
  );
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function shuffled(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function profile(data = {}) {
  const number = (n, max) => (Number.isInteger(n) && n >= 0 && n < max ? n : 0);
  const name =
    typeof data?.name === 'string'
      ? data.name
          .replace(/[^\p{L}\p{N} _-]/gu, '')
          .trim()
          .slice(0, 14)
      : '';
  return {
    name: name || 'Echo',
    mask: number(data?.mask, 6),
    coat: number(data?.coat, 6),
    hat: number(data?.hat, 5),
  };
}
export function tally(ballots, priority) {
  const counts = new Map();
  for (const id of ballots) counts.set(id, (counts.get(id) || 0) + 1);
  const max = Math.max(...counts.values());
  const top = [...counts.keys()].filter((id) => counts.get(id) === max);
  return top.length === 1 ? top[0] : top.includes(priority) ? priority : null;
}
export class Game {
  constructor(humans, now = Date.now()) {
    if (!humans.length || humans.length > 16) throw Error('Invalid party');
    const deck = shuffled(roles),
      pool = shuffled(names.filter((n) => !humans.some((h) => h.name?.toLowerCase() === n.toLowerCase())));
    this.players = Array.from({ length: 16 }, (_, id) => {
      const bot = id >= humans.length,
        role = deck[id];
      const looks = bot
        ? {
            name: pool.pop(),
            mask: id % 6,
            coat: (id * 5 + Math.floor(id / 6)) % 6,
            hat: Math.floor(Math.random() * 5),
          }
        : profile(humans[id]);
      return {
        ...looks,
        id,
        bot,
        role,
        side: team(role),
        alive: true,
        spent: false,
        claims: null,
        suspicion: Array(16).fill(0),
        bluff: pick(['bell', 'tracker', 'briar', 'guard']),
        last: null,
        info: [],
        asked: -1,
      };
    });
    this.logs = [];
    this.serial = 0;
    this.round = 1;
    this.marks = [];
    this.winner = null;
    this.enter('night', now);
  }
  get living() {
    return this.players.filter((p) => p.alive);
  }
  log(type, data = {}, to = null) {
    this.logs.push({ type, ...data, to, seq: ++this.serial });
    if (this.logs.length > 240) this.logs.shift();
  }
  enter(phase, now) {
    this.phase = phase;
    this.turn = (this.turn || 0) + 1;
    this.ends = now + (phases[phase] || 0) * 1000;
    this.talkAt = now + 2300;
    this.replies = [];
    this.talkers = shuffled(this.living.filter((p) => p.bot));
    for (const p of this.players) {
      p.ready = false;
      p.choice = null;
      p.asked = -1;
      p.accused = false;
      p.declared = false;
    }
    this.log(phase, { round: this.round });
    if (phase === 'night') {
      this.talkers = this.talkers.filter((p) => p.side === 'pack');
      if (this.round === 1) {
        for (const p of this.players.filter((p) => !p.bot))
          this.log('brief', { role: p.role, side: p.side }, p.id);
      }
    }
  }
  targets(p) {
    if (!p.alive || this.winner) return [];
    return this.living
      .filter((q) => {
        if (this.phase === 'night') {
          if (p.role === 'guard') return q.id !== p.last;
          if (p.side === 'pack') return q.side !== 'pack';
          if (p.role === 'thief') return q !== p && !this.marks.includes(q.id);
          if (!['oracle', 'tracker'].includes(p.role)) return false;
        }
        return p !== q;
      })
      .map((q) => q.id);
  }
  view(id) {
    const me = this.players[id];
    const reveal = (p) =>
      this.winner ||
      p === me ||
      !p.alive ||
      (me.side === 'pack' && p.side === 'pack') ||
      (me.role === 'twin' && p.role === 'twin');
    return {
      id,
      phase: this.phase,
      round: this.round,
      turn: this.turn,
      winner: this.winner,
      remaining: this.ends - Date.now(),
      targets: this.targets(me),
      choice: me.choice,
      ready: me.ready,
      marks: this.marks.length,
      declared: me.declared,
      accused: me.accused,
      asked: me.asked,
      marked: me.role === 'thief' ? this.marks : [],
      spent: me.spent,
      info: me.info,
      players: this.players.map((p) => ({
        ...profile(p),
        id: p.id,
        bot: p.bot,
        alive: p.alive,
        role: reveal(p) ? p.role : null,
        claim: p.claims,
        vote:
          this.phase === 'vote' || (this.phase === 'night' && me.side === 'pack' && p.side === 'pack')
            ? p.choice
            : null,
      })),
      logs: this.logs
        .filter((e) => e.to === null || e.to === id || (e.to === 'pack' && me.side === 'pack'))
        .slice(-85)
        .map(({ to, ...e }) => e),
    };
  }
  claim(p, role) {
    if (p.claims === role) return false;
    this.log('claim', { by: p.id, role });
    if (p.claims) this.doubt(p.id, 2);
    p.claims = role;
    if (this.living.filter((q) => q.claims === role).length > roles.filter((r) => r === role).length) {
      for (const q of this.living.filter((q) => q.claims === role)) this.doubt(q.id, 2);
      this.log('conflict', { role });
    }
    return true;
  }
  doubt(id, weight) {
    for (const q of this.living) q.suspicion[id] += weight;
  }
  question(p, q, now) {
    if (p.asked === q.id) return false;
    p.asked = q.id;
    this.log('ask', { by: p.id, target: q.id });
    if (q.bot && !this.replies.some((r) => r.id === q.id)) this.replies.push({ id: q.id, at: now + 1200 });
    return true;
  }
  act(id, msg, now = Date.now()) {
    const p = this.players[id];
    if (this.winner || !p || p.bot || !msg || msg.turn !== this.turn) return false;
    const q = this.players[msg.target];
    if (msg.kind === 'ready') {
      if (!p.alive && this.living.some((a) => !a.bot)) return false;
      p.ready = !p.ready;
      if (this.living.every((a) => a.bot || a.ready)) this.advance(now);
      return true;
    }
    if (!p.alive) return false;
    if (msg.kind === 'pick' && this.phase !== 'day' && this.targets(p).includes(msg.target)) {
      p.choice = p.choice === msg.target ? null : msg.target;
      p.ready = false;
      return true;
    }
    if (msg.kind === 'say' && typeof msg.text === 'string') {
      const text = msg.text
        .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
        .trim()
        .slice(0, 160);
      if (!text || this.phase === 'vote' || (this.phase === 'night' && p.side !== 'pack')) return false;
      if (this.phase === 'day' && /role|claim|роля|какъв|каква/i.test(text)) {
        const num = text.match(/(?:^|\s)#?(1[0-6]|[1-9])\b/);
        const target = num
          ? this.players[Number(num[1]) - 1]
          : this.living
              .filter((a) => a !== p && text.toLowerCase().includes(a.name.toLowerCase()))
              .sort((a, b) => b.name.length - a.name.length)[0];
        if (target?.alive && target !== p && p.asked !== target.id) return this.question(p, target, now);
      }
      this.log('say', { by: id, text }, this.phase === 'night' ? 'pack' : null);
      return true;
    }
    if (this.phase !== 'day') return false;
    if (msg.kind === 'claim' && roles.includes(msg.role) && !p.declared) {
      p.declared = this.claim(p, msg.role);
      return p.declared;
    }
    if (!this.targets(p).includes(msg.target)) return false;
    if (msg.kind === 'ask') return this.question(p, q, now);
    if (msg.kind === 'accuse' && !p.accused) {
      p.accused = true;
      this.log('accuse', { by: id, target: q.id });
      this.doubt(q.id, 2);
      return true;
    }
    return false;
  }
  // Bots use their own observations, public accusations and their known allies.
  choose(p, ids) {
    let max = -Infinity,
      result = null;
    for (const id of ids) {
      const q = this.players[id];
      let score = Math.random() * 3;
      if (p.side === 'pack' && this.living.some((w) => w.side === 'pack' && w.choice === id)) score += 2.2;
      if (this.phase === 'night') {
        if (p.side === 'pack' && ['oracle', 'guard', 'tracker'].includes(q.claims)) score += 2;
        if (p.role === 'guard' && q.claims === 'oracle') score += 2;
        if (p.role === 'oracle' && p.info.some((e) => e.target === id)) score -= 10;
        if (p.role === 'tracker' && p.last === id) score -= 3;
      } else {
        score += p.suspicion[id];
        if ((p.side === 'pack' && q.side === 'pack') || (p.role === 'twin' && q.role === 'twin')) score -= 50;
        if (p.role === 'oracle' && p.info.some((e) => e.target === id && e.side === 'village')) score -= 50;
      }
      if (score > max) {
        result = id;
        max = score;
      }
    }
    return result;
  }
  speak(p, now) {
    const target = this.choose(p, this.targets(p));
    if (target === null) return;
    const info = p.info.at(-1);
    if (info && info.round === this.round && this.players[info.target].alive) {
      if (info.type === 'read' && info.side !== 'village') {
        this.claim(p, p.role);
        this.log('report', { by: p.id, target: info.target, side: info.side });
        this.doubt(info.target, 5);
        return;
      }
      if (info.type === 'trail' && info.visit !== null && !this.players[info.visit].alive) {
        this.claim(p, p.role);
        this.log('seen', { by: p.id, target: info.target, visit: info.visit });
        this.doubt(info.target, 3);
        return;
      }
    }
    if (p.side === 'pack' && !p.claims && this.round >= 2 && Math.random() < 0.14) {
      this.claim(p, 'oracle');
      this.log('report', { by: p.id, target, side: 'pack' });
      this.doubt(target, 3);
      return;
    }
    if (p.suspicion[p.id] >= 2 && !p.claims) {
      this.claim(p, p.side === 'village' ? p.role : p.bluff);
      return;
    }
    if (Math.random() < 0.32 && !this.players[target].claims)
      return this.question(p, this.players[target], now);
    const q = this.players[target];
    this.log(q.claims ? 'distrust' : pick(['accuse', 'lean', 'check']), { by: p.id, target, role: q.claims });
    this.doubt(target, 0.65);
  }
  tick(now = Date.now()) {
    if (this.winner) return false;
    if (now >= this.ends) {
      this.advance(now);
      return true;
    }
    if (this.phase === 'night' && now >= this.talkAt && this.talkers.length) {
      const wolf = this.talkers.pop();
      wolf.choice = this.choose(wolf, this.targets(wolf));
      this.log('hunt', { by: wolf.id, target: wolf.choice }, 'pack');
      this.talkAt = now + 3500;
      return true;
    }
    if (this.phase === 'vote' && now >= this.talkAt && this.talkers.length) {
      const voter = this.talkers.pop();
      voter.choice = this.choose(voter, this.targets(voter));
      this.talkAt = now + 1100;
      return true;
    }
    if (this.phase !== 'day') return false;
    if (this.replies[0]?.at <= now) {
      const q = this.players[this.replies.shift().id];
      if (q.claims) this.log('repeat', { by: q.id, role: q.claims });
      else this.claim(q, q.side === 'village' ? q.role : q.bluff);
      return true;
    }
    if (now >= this.talkAt && this.talkers.length) {
      this.speak(this.talkers.pop(), now);
      this.talkAt = now + 2800 + Math.random() * 1800;
      return true;
    }
    return false;
  }
  night() {
    const living = this.living;
    const picks = (role) => living.filter((p) => p.role === role && p.choice !== null);
    const guards = picks('guard').map((p) => p.choice);
    const wolves = living.filter((p) => p.side === 'pack' && p.choice !== null);
    const prey = tally(
      wolves.map((p) => p.choice),
      picks('alpha')[0]?.choice,
    );
    const target = this.players[prey];
    const thief = picks('thief')[0];
    // All visits happen together. A thief removed tonight cannot score.
    for (const p of [...picks('oracle'), ...picks('tracker')]) {
      const q = this.players[p.choice];
      const detail =
        p.role === 'oracle'
          ? { type: 'read', side: q.side }
          : { type: 'trail', visit: q.side === 'pack' ? prey : q.choice };
      const clue = { ...detail, round: this.round, target: q.id };
      p.info.push(clue);
      this.log(clue.type, clue, p.id);
      if (p.role === 'oracle') p.suspicion[q.id] = q.side === 'village' ? -30 : 30;
    }
    if (target && !guards.includes(prey) && !(target.role === 'briar' && !target.spent)) {
      this.remove(target);
    } else {
      if (target && !guards.includes(prey)) {
        target.spent = true;
        this.log('saved', {}, target.id);
      }
      this.log('quiet');
    }
    if (thief?.alive && this.players[thief.choice].alive && !guards.includes(thief.choice)) {
      this.marks.push(thief.choice);
      this.log('stolen', { count: this.marks.length });
    }
    for (const p of living) p.last = p.choice;
  }
  remove(p) {
    p.alive = false;
    this.log('out', { target: p.id, role: p.role });
  }
  vote() {
    const ballots = [];
    for (const p of this.living) {
      if (p.choice === null) continue;
      ballots.push(p.choice);
      if (p.role === 'bell') ballots.push(p.choice);
    }
    const id = tally(ballots);
    this.log('results', {
      ballots: this.living.filter((p) => p.choice !== null).map((p) => [p.id, p.choice]),
    });
    if (id === null) this.log('tie');
    else {
      const out = this.players[id];
      this.remove(out);
      for (const voter of this.living)
        if (voter.choice === id) this.doubt(voter.id, out.side === 'village' ? 0.65 : -1.3);
    }
  }
  outcome() {
    const living = this.living,
      wolves = living.filter((p) => p.side === 'pack').length;
    const thief = living.some((p) => p.role === 'thief');
    if (thief && (this.marks.length >= 6 || (!wolves && living.length <= 2))) return 'solo';
    if (!wolves && !thief) return 'village';
    if (wolves * 2 >= living.length) return 'pack';
    if (this.round >= 10 && this.phase === 'vote') return 'draw';
    return null;
  }
  advance(now = Date.now()) {
    if (this.winner) return;
    if (this.phase === 'day') {
      this.enter('vote', now);
      return;
    }
    for (const p of this.living.filter((p) => p.bot && p.choice === null))
      p.choice = this.choose(p, this.targets(p));
    if (this.phase === 'night') this.night();
    else this.vote();
    this.winner = this.outcome();
    if (this.winner) {
      this.enter('end', now);
      return;
    }
    if (this.phase === 'vote') this.round++;
    this.enter(this.phase === 'night' ? 'day' : 'night', now);
  }
}
