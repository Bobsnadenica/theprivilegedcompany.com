// The host owns the deck, private clues and bot decisions. Only view() goes over the wire.
import { personalities } from './personalities.mjs?v=3';
export const roles = [
  'oracle',
  'aura',
  'guard',
  'tracker',
  'bodyguard',
  'twin',
  'twin',
  'bell',
  'medium',
  'briar',
  'loud',
  'alpha',
  'wolf',
  'wolfseer',
  'junior',
  'thief',
];
export const team = (role) =>
  ['wolf', 'alpha', 'junior', 'wolfseer'].includes(role) ? 'pack' : role === 'thief' ? 'solo' : 'village';
export const phases = { night: 40, day: 60, vote: 25 };
const investigator = (p) => ['oracle', 'aura'].includes(p.role) || (p.role === 'wolfseer' && !p.resigned);
const hunter = (p) => p.side === 'pack' && !investigator(p);
const personality = (p) => personalities[p.persona] || personalities[0];
export const voteWeight = (role, phase, revealed) =>
  (phase === 'night' && role === 'alpha') || (phase === 'vote' && role === 'bell' && revealed) ? 2 : 1;
const aura = (p) =>
  ['alpha', 'medium', 'thief'].includes(p.role) ? 'unknown' : p.side === 'pack' ? 'evil' : 'good';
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
    mask: number(data?.mask, 16),
    skin: number(data?.skin, 6),
    hair: number(data?.hair, 8),
    coat: number(data?.coat, 6),
    hat: number(data?.hat, 6),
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
    const deck = shuffled(roles);
    const cast = shuffled(personalities.map((_, i) => i));
    this.humanSeats = shuffled(roles.map((_, i) => i)).slice(0, humans.length);
    const names = new Set(humans.map((h) => profile(h).name.toLowerCase()));
    const occupied = new Set(humans.map((h) => profile(h).mask));
    const styles = shuffled(roles.map((_, i) => i).filter((i) => !occupied.has(i)));
    this.players = Array.from({ length: 16 }, (_, id) => {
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
            hat: (id + Math.floor(id / 6)) % 6,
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
        claims: null,
        revealed: false,
        suspicion: Array(16).fill(0),
        persona,
        trust: bot ? personalities[persona].trust : 1,
        tag: null,
        injured: false,
        resigned: false,
        bluff: pick(['loud', 'tracker', 'briar', 'guard', 'bodyguard', 'twin']),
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
    this.enter('night', now);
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
    this.settling = false;
    this.reconsidered = false;
    this.turn = (this.turn || 0) + 1;
    this.ends = now + (phases[phase] || 0) * 1000;
    this.talkAt = now + (phase === 'vote' ? 1100 : 2250);
    this.replies = [];
    this.talkers = this.living
      .filter((p) => p.bot)
      .map((p) => ({ p, order: personality(p).initiative + Math.random() * 0.8 }))
      .sort((a, b) => a.order - b.order)
      .map(({ p }) => p);
    for (const p of this.players) {
      p.ready = false;
      p.checked = false;
      p.choice = null;
      p.asked = -1;
      p.accused = false;
      p.declared = false;
    }
    this.log(phase, { round: this.round });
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
      }
    }
  }
  targets(p) {
    if (!p.alive || this.winner || p.checked || this.settling) return [];
    if (this.phase === 'night' && p.role === 'medium')
      return p.spent ? [] : this.players.filter((q) => !q.alive && q.side === 'village').map((q) => q.id);
    return this.living
      .filter((q) => {
        if (p === q) return false;
        if (this.phase !== 'night') return true;
        if (p.side === 'pack') return q.side !== 'pack';
        if (p.role === 'thief') return !this.marks.includes(q.id);
        if (p.role === 'briar' && p.injured) return false;
        return ['oracle', 'aura', 'tracker', 'guard', 'briar', 'bodyguard', 'loud'].includes(p.role);
      })
      .map((q) => q.id);
  }
  resign(p) {
    p.resigned = true;
    p.choice = null;
    p.ready = false;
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
          ['guard', 'medium', 'oracle', 'thief'].includes(q.role) &&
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
      settling: this.settling,
      required: Math.max(1, Math.floor(this.living.length / 2)),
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
        vote:
          this.phase === 'vote' || (this.phase === 'night' && me.side === 'pack' && hunter(p))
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
    if (p.role !== 'bell' || p.revealed || !p.alive || this.phase !== 'day') return false;
    p.revealed = true;
    p.claims = null;
    this.log('confirmed', { target: p.id, role: p.role });
    return true;
  }
  claim(p, role) {
    if (p.claims === role || p.revealed) return false;
    this.log('claim', { by: p.id, role });
    if (p.claims) {
      this.log('changed', { target: p.id, role: p.claims });
      this.doubt(p.id, 3);
    }
    p.claims = role;
    const available =
      roles.filter((r) => r === role).length -
      this.players.filter((q) => (!q.alive || q.revealed) && q.role === role).length;
    if (this.living.filter((q) => q.claims === role).length > available) {
      for (const q of this.living.filter((q) => q.claims === role)) this.doubt(q.id, 2);
      this.log('conflict', { role });
    }
    return true;
  }
  doubt(id, weight) {
    for (const q of this.living) q.suspicion[id] += weight * q.trust;
  }
  question(p, q, now) {
    if (p.asked === q.id || q.revealed) return false;
    p.asked = q.id;
    this.log('ask', { by: p.id, target: q.id });
    if (q.bot && !q.revealed && !this.replies.some((r) => r.id === q.id))
      this.replies.push({ id: q.id, at: now + 1200 });
    return true;
  }
  act(id, msg, now = Date.now()) {
    const p = this.players[id];
    if (this.winner || this.settling || !p || p.bot || !msg || msg.turn !== this.turn) return false;
    const q = this.players[msg.target];
    if (msg.kind === 'ready') {
      if (!p.alive && this.living.some((a) => !a.bot)) return false;
      p.ready = !p.ready;
      if (this.living.every((a) => a.bot || a.ready)) {
        if (this.phase === 'vote') {
          this.finalizeVotes();
          this.settling = true;
          this.ends = now + 1650;
        } else this.advance(now);
      }
      return true;
    }
    if (
      this.phase === 'night' &&
      msg.kind === 'say' &&
      (!p.alive || p.role === 'medium') &&
      typeof msg.text === 'string'
    ) {
      const text = chatText(msg.text);
      if (!text) return false;
      // Capture recipients now. Newly eliminated players cannot read past private conversations.
      this.log(
        'spirit',
        { text, medium: p.alive },
        this.players.filter((a) => !a.alive || a.role === 'medium').map((a) => a.id),
      );
      return true;
    }
    if (!p.alive) return false;
    if (this.phase === 'night' && msg.kind === 'inspect') return this.inspect(p);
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
      p.ready = false;
      return true;
    }
    if (msg.kind === 'pick' && this.phase !== 'day' && this.targets(p).includes(msg.target)) {
      p.choice = p.choice === msg.target ? null : msg.target;
      p.ready = false;
      return true;
    }
    if (msg.kind === 'say' && typeof msg.text === 'string') {
      const text = chatText(msg.text);
      if (msg.whisper) {
        if (p.role !== 'alpha' || this.phase !== 'day' || !text) return false;
        this.log('whisper', { by: p.id, text }, 'pack');
        return true;
      }
      if (!text || (this.phase === 'night' && p.side !== 'pack')) return false;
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
    if (msg.kind === 'reveal') return this.revealMayor(p);
    if (msg.kind === 'claim' && roles.includes(msg.role) && !p.declared && !p.revealed) {
      if (p.claims === msg.role) {
        this.log('repeat', { by: p.id, role: p.claims });
        p.declared = true;
        return true;
      }
      p.declared = this.claim(p, msg.role);
      return p.declared;
    }
    if (!this.targets(p).includes(msg.target)) return false;
    if (msg.kind === 'ask') return this.question(p, q, now);
    if (msg.kind === 'accuse' && !p.accused) {
      p.accused = true;
      this.log('accuse', { by: id, target: q.id });
      this.doubt(q.id, 2);
      if (q.bot && !q.revealed && !this.replies.some((r) => r.id === q.id))
        this.replies.push({ id: q.id, at: now + 1200 });
      return true;
    }
    return false;
  }
  // An accusation is evidence of who said what. Only a public reveal settles it.
  report(p, target, side) {
    const entry = { by: p.id, target, side };
    this.reports.push(entry);
    this.log('report', entry);
    for (const observer of this.living) {
      if (observer === p) continue;
      const credibility = Math.max(0.25, Math.min(1.5, 1 - observer.suspicion[p.id] / 6));
      observer.suspicion[target] += (side === 'village' ? -2 : 4) * credibility * observer.trust;
    }
  }
  // Bots use their own observations, public accusations and their known allies.
  choose(p, ids) {
    const mind = personality(p);
    let max = -Infinity,
      result = null;
    const living = this.living;
    for (const id of ids) {
      const q = this.players[id];
      let score = Math.random() * (2.2 + mind.caution);
      const known = p.info.find((e) => e.type === 'read' && e.target === id);
      const impression = p.info.find((e) => e.type === 'aura' && e.target === id);
      if (this.phase === 'night') {
        if (hunter(p)) {
          if (living.some((w) => hunter(w) && w.choice === id)) score += 1.2 + 2.6 * mind.conformity;
          // An exposed Seer often attracts protection. Scout for the Doctor and the
          // solo rival instead of repeatedly hitting the same protected seat.
          const priority = {
            oracle: 3,
            medium: 4,
            guard: 6,
            thief: 6,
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
        } else if (investigator(p)) {
          if (q.revealed || known || impression) score -= 20;
          score += Math.min(3, Math.max(0, p.suspicion[id]));
          if (q.claims) score += mind.curiosity * 1.7;
        } else if (p.role === 'medium') {
          score += { oracle: 8, aura: 5, bell: 4, guard: 4, tracker: 2 }[q.role] || 0;
        } else if (p.role === 'loud') {
          score += Math.min(3, p.suspicion[id]) - (q.revealed ? 10 : 0);
        } else if (p.role === 'thief') {
          if (['oracle', 'guard', 'aura'].includes(q.claims)) score -= 2;
        } else {
          if (['oracle', 'aura'].includes(q.claims)) score += 2.4;
          if (q.revealed) score += 1.5;
          score -= Math.min(3, p.suspicion[id] * 0.55);
          if (p.last === id) score -= mind.curiosity;
        }
      } else {
        if (p.side === 'village' && (q.revealed || known?.side === 'village' || impression?.aura === 'good'))
          continue;
        if ((p.side === 'pack' && q.side === 'pack') || (p.role === 'twin' && q.role === 'twin')) continue;
        if (p.side === 'village' && (known || impression?.aura === 'evil')) return id;
        score += p.suspicion[id];
        if (p.side === 'pack') {
          if (known?.role === 'oracle' || q.claims === 'oracle') score += 1.6;
          if (known?.role === 'thief' && this.marks.length >= 3) score += 4;
          if (q.revealed) score -= 2;
        }
        if (this.phase === 'vote') {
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
    for (const p of voters) if (p.choice === null) p.choice = this.choose(p, this.targets(p));
    // Late voters can compromise between visible leaders, never against a known ally.
    const counts = new Map();
    for (const v of this.living)
      if (v.choice !== null)
        counts.set(v.choice, (counts.get(v.choice) || 0) + voteWeight(v.role, 'vote', v.revealed));
    const leaders = [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([id]) => id);
    for (const p of voters) {
      const mind = personality(p);
      if (leaders.includes(p.choice) || Math.random() > 0.45 + mind.conformity * 0.55) continue;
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
  speak(p, now) {
    const target = this.choose(p, this.targets(p));
    if (target === null) return;
    const info = p.info.at(-1);
    if (p.side === 'pack' && this.marks.length >= 3) {
      const rival = p.info.find((e) => e.role === 'thief' && this.players[e.target].alive);
      if (rival && !this.reports.some((r) => r.target === rival.target && r.side === 'solo')) {
        this.log('accuse', { by: p.id, target: rival.target });
        this.doubt(rival.target, 1.1);
        return;
      }
    }
    if (p.side === 'village' && info && info.round === this.round && this.players[info.target].alive) {
      if (info.type === 'read' && (info.side !== 'village' || p.suspicion[info.target] >= 2)) {
        this.claim(p, p.role);
        this.report(p, info.target, info.side);
        return;
      }
      if (info.type === 'aura' && info.aura === 'evil') {
        this.claim(p, p.role);
        this.report(p, info.target, 'pack');
        return;
      }
    }
    if (info?.type === 'suspects' && info.round === this.round) {
      this.claim(p, p.role);
      this.log('suspects', { ...info, by: p.id });
      for (const id of info.suspects) this.doubt(id, 1.35);
      return;
    }
    if (
      p.side === 'pack' &&
      !this.players[target].revealed &&
      !p.claims &&
      this.round >= 2 &&
      Math.random() < personality(p).bluff * 0.38
    ) {
      this.claim(p, 'oracle');
      this.report(p, target, 'pack');
      return;
    }
    if (p.suspicion[p.id] >= 1.15 + personality(p).caution * 1.7 && !p.claims && !p.revealed) {
      if (this.revealMayor(p)) return;
      this.claim(p, p.side === 'village' ? p.role : p.bluff);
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
    if (
      Math.random() < personality(p).curiosity * 0.72 &&
      !this.players[target].claims &&
      !this.players[target].revealed
    )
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
    if (this.settling) return false;
    if (this.phase === 'vote' && !this.reconsidered && now >= this.ends - 5200) {
      this.finalizeVotes();
      return true;
    }
    if (this.phase === 'night' && now >= this.talkAt && this.talkers.length) {
      const wolf = this.talkers.pop();
      wolf.choice = this.choose(wolf, this.targets(wolf));
      if (investigator(wolf)) this.inspect(wolf);
      else this.log('hunt', { by: wolf.id, target: wolf.choice }, 'pack');
      this.talkAt = now + 3500;
      return true;
    }
    if (this.phase === 'vote' && now >= this.talkAt && this.talkers.length) {
      const voter = this.talkers.pop();
      voter.choice = this.choose(voter, this.targets(voter));
      this.talkAt = now + 820 + Math.random() * 330;
      return true;
    }
    if (this.phase !== 'day') return false;
    if (this.replies[0]?.at <= now) {
      const q = this.players[this.replies.shift().id];
      if (q.revealed || (q.suspicion[q.id] >= 1 && this.revealMayor(q))) return true;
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
    const protectedIds = picks('guard').map((p) => p.choice);
    const wolves = living.filter((w) => hunter(w) && w.choice !== null);
    const prey = tally(wolves.flatMap((w) => Array(voteWeight(w.role, 'night')).fill(w.choice)));
    const attacker = ['wolf', 'junior', 'alpha', 'wolfseer']
      .map((role) => wolves.find((w) => w.role === role && w.choice === prey))
      .find(Boolean);
    const target = this.players[prey];
    const thief = picks('thief')[0];
    const medium = picks('medium')[0];
    for (const p of picks('loud')) p.tag = p.choice;
    const before = living.length;
    let victim = null;
    if (target && !protectedIds.includes(prey)) {
      const tough = living.find((p) => p.role === 'briar' && (p === target || p.choice === prey));
      const body = living.find((p) => p.role === 'bodyguard' && (p === target || p.choice === prey));
      if (tough) {
        tough.injured = true;
        this.clue(tough, { type: 'read', target: attacker.id, side: 'pack', role: attacker.role });
        this.clue(attacker, { type: 'read', target: tough.id, side: 'village', role: tough.role });
        this.log('injured', {}, tough.id);
      } else if (body && !body.spent) {
        body.spent = true;
        this.log('saved', {}, body.id);
      } else {
        victim = body || target;
        this.remove(victim);
      }
    }
    this.repulsed = target?.alive ? prey : null;
    if (this.living.length === before) this.log('quiet');
    for (const p of picks('tracker')) {
      if (victim && p.choice === victim.id) {
        const other = pick(this.living.filter((a) => a !== attacker && a !== p));
        const suspects = shuffled(other ? [other.id, attacker.id] : [attacker.id]);
        this.clue(p, { type: 'suspects', target: victim.id, suspects });
        for (const id of suspects) p.suspicion[id] += 2;
      } else this.clue(p, { type: 'noLead', target: p.choice });
    }
    if (thief?.alive && this.players[thief.choice].alive && !protectedIds.includes(thief.choice)) {
      this.marks.push(thief.choice);
      this.log('stolen', { count: this.marks.length });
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
  remove(p) {
    if (!p.alive) return;
    p.alive = false;
    this.log('out', { target: p.id, role: p.role });
    const tagged = this.players[p.tag];
    if (tagged?.alive) {
      if (p.role === 'loud') {
        tagged.revealed = true;
        tagged.claims = null;
        this.log('confirmed', { target: tagged.id, role: tagged.role });
      }
      if (p.role === 'junior') {
        this.log('linked', { target: tagged.id });
        this.remove(tagged);
      }
    }
    p.tag = null;
    for (const report of this.reports.filter((r) => r.target === p.id)) {
      const accurate = report.side === p.side;
      this.doubt(report.by, accurate ? -2.5 : 6);
      this.log(accurate ? 'supported' : 'refuted', { target: report.by, visit: p.id });
    }
  }
  vote() {
    const ballots = [];
    for (const p of this.living) {
      if (p.choice === null) continue;
      ballots.push(p.choice);
      if (voteWeight(p.role, 'vote', p.revealed) === 2) ballots.push(p.choice);
    }
    const leader = tally(ballots);
    const required = Math.max(1, Math.floor(this.living.length / 2));
    const id = leader !== null && ballots.filter((i) => i === leader).length >= required ? leader : null;
    this.lastVote =
      id === null ? null : { out: id, voters: this.living.filter((p) => p.choice === id).map((p) => p.id) };
    this.log('results', {
      ballots: this.living.filter((p) => p.choice !== null).map((p) => [p.id, p.choice]),
    });
    if (id === null) this.log(leader === null ? 'tie' : 'shortfall', { required });
    else {
      const out = this.players[id];
      this.remove(out);
      for (const voter of this.living) {
        if (voter.choice === id) this.doubt(voter.id, out.side === 'village' ? 0.55 : -0.75);
      }
    }
    for (const p of this.living.filter((a) => a.injured)) {
      this.log('wounds', { target: p.id });
      this.remove(p);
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
      // Short discussions still give witnesses a chance to share time-sensitive evidence.
      for (const p of this.talkers) {
        const clue = p.info.at(-1);
        if (
          p.side === 'village' &&
          clue?.round === this.round &&
          ((clue.type === 'read' && clue.side !== 'village') ||
            clue.aura === 'evil' ||
            clue.type === 'suspects')
        )
          this.speak(p, now);
      }
      this.enter('vote', now);
      return;
    }
    if (this.phase === 'night') {
      // Resolve scouts before any remaining pack ballots, even on an early skip.
      for (const p of this.living.filter(investigator)) {
        if (p.bot && p.choice === null) p.choice = this.choose(p, this.targets(p));
        this.inspect(p);
      }
      for (const p of this.living.filter((p) => p.bot && p.choice === null && !p.checked))
        p.choice = this.choose(p, this.targets(p));
      this.night();
    } else {
      this.finalizeVotes();
      this.vote();
    }
    this.winner = this.outcome();
    if (this.winner) {
      this.enter('end', now);
      return;
    }
    if (this.phase === 'vote') this.round++;
    this.enter(this.phase === 'night' ? 'day' : 'night', now);
  }
}
