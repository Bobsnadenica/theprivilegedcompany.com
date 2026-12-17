import { defaults, validSettings, choices } from './settings.mjs?v=8';
import { Game, profile, roles } from './game.mjs?v=8';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const validCode = (code) => /^[A-HJ-NP-Z2-9]{7}$/.test(code);
const roomId = (code) => 'moonhollow-v8-' + code;
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(7)), (v) => alphabet[v % 32]).join('');
let library;
function loadPeer() {
  if (!library)
    library = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('./vendor/peerjs.min.js', import.meta.url).href;
      script.onload = () => resolve(window.Peer);
      script.onerror = () => {
        library = null;
        reject(Error('offline'));
      };
      document.head.append(script);
    });
  return library;
}
// In friends mode guests submit intentions only. The host chooses their seat
// from the connected data channel, never from a field in a move.
export class Room {
  constructor(person, render, onError) {
    this.person = profile(person);
    this.render = render;
    this.onError = onError;
    this.members = new Map();
    this.connections = new Set();
    this.host = true;
    this.settings = { ...defaults };
    this.closed = false;
  }
  quick() {
    this.quickMode = true;
    this.start();
  }
  async connect(joinCode) {
    this.host = !joinCode;
    this.code = joinCode || code();
    this.timeout = setTimeout(() => this.fail('offline'), 18000);
    try {
      const Peer = await loadPeer();
      if (this.closed) return;
      const peer = (this.peer = new Peer(this.host ? roomId(this.code) : 'guest-' + crypto.randomUUID()));
      peer.on('error', (e) => {
        if (this.closed) return;
        if (e.type === 'peer-unavailable') return this.fail('missing');
        if (this.host && e.type === 'webrtc') return;
        if (!this.connected || peer.destroyed) this.fail('offline');
      });
      peer.on('disconnected', () => {
        if (!this.closed && !this.game && this.host) this.fail('offline');
      });
      peer.on('open', () => {
        if (this.closed) return;
        if (this.host) {
          this.connected = true;
          clearTimeout(this.timeout);
          peer.on('connection', (conn) => this.accept(conn));
          this.sync();
        } else {
          const c = (this.channel = peer.connect(roomId(this.code), {
            reliable: true,
            serialization: 'json',
          }));
          c.on('open', () => c.send({ kind: 'join', person: this.person }));
          c.on('data', (data) => {
            if (this.closed) return;
            if (data?.error)
              return this.fail(['full', 'started'].includes(data.error) ? data.error : 'offline');
            if (!validView(data)) return this.fail('offline');
            this.connected = true;
            clearTimeout(this.timeout);
            this.render(data);
          });
          const lost = () => this.fail(this.connected ? 'lost' : 'missing');
          c.on('close', lost);
          c.on('error', lost);
        }
      });
    } catch {
      this.fail('offline');
    }
  }
  accept(conn) {
    if (this.closed || this.connections.size >= 20) {
      conn.close();
      return;
    }
    this.connections.add(conn);
    let last = 0,
      burst = 0;
    const timer = setTimeout(() => {
      if (!this.members.has(conn)) conn.close();
    }, 9000);
    const drop = () => {
      clearTimeout(timer);
      this.connections.delete(conn);
      const seat = this.members.get(conn);
      if (!seat || this.closed) return;
      this.members.delete(conn);
      if (this.game && !this.game.winner) {
        if (this.settings.fill) this.game.replaceGuest(seat.id);
        else {
          // A friends-only room never hands a human seat or its secrets to a bot.
          clearInterval(this.interval);
          this.game = null;
          this.interrupted = true;
        }
      }
      this.sync();
    };
    conn.on('close', drop);
    conn.on('error', drop);
    conn.on('data', (msg) => {
      if (this.closed || !conn.open || !this.connections.has(conn) || !msg) return;
      const seat = this.members.get(conn);
      if (!seat) {
        if (msg.kind !== 'join') return;
        if (this.members.size + 1 >= this.settings.size || this.game) {
          conn.send({ error: this.game ? 'started' : 'full' });
          setTimeout(() => conn.close(), 500);
          return;
        }
        clearTimeout(timer);
        // Default nicknames often match. Keep typed questions unambiguous.
        const person = profile(msg.person);
        const guests = [this.person, ...Array.from(this.members.values(), (s) => s.person)];
        const names = guests.map((p) => p.name.toLowerCase());
        // Keep matching default profiles distinguishable in the lobby and every rematch.
        if (
          guests.some((g) =>
            ['mask', 'skin', 'hair', 'coat', 'hat', 'beard', 'iris', 'eyes', 'details'].every(
              (k) => g[k] === person[k],
            ),
          )
        ) {
          const original = profile({ mask: person.mask });
          while (guests.some((g) => g.mask === person.mask)) person.mask = (person.mask + 1) % 16;
          const replacement = profile({ mask: person.mask });
          for (const key of ['eyes', 'iris', 'beard', 'details']) {
            if (person[key] === original[key]) person[key] = replacement[key];
          }
        }
        const base = person.name;
        for (let i = 2; names.includes(person.name.toLowerCase()); i++) {
          const suffix = '-' + i;
          person.name = base.slice(0, 14 - suffix.length) + suffix;
        }
        this.members.set(conn, { person });
        this.sync();
        return;
      }
      const now = Date.now();
      // Allow short bursts of chat and actions but bound sustained traffic.
      if (now - last >= 1000) {
        last = now;
        burst = 0;
      }
      if (++burst > 8) return;
      if (this.game?.act(seat.id, msg)) this.sync();
    });
  }
  configure(settings) {
    if (
      !this.host ||
      this.closed ||
      this.game ||
      !validSettings(settings) ||
      settings.size <= this.members.size
    )
      return false;
    this.settings = { ...settings, lineup: settings.size < 10 ? 'classic' : settings.lineup };
    if (this.connected) this.sync();
    return true;
  }
  start() {
    if (!this.host || this.game || this.closed) return;
    const { size, fill, night, day, vote, lineup, voting, killer } = this.settings;
    if (!fill && this.members.size + 1 !== size) return;
    this.interrupted = false;
    const people = [this.person];
    for (const seat of this.members.values()) {
      seat.id = people.length;
      people.push(seat.person);
    }
    this.game = new Game(people, Date.now(), {
      size,
      fill,
      lineup,
      timings: { night, day, vote },
      voting: voting === 'random' ? undefined : voting,
      killer: killer === 'random' ? undefined : killer,
    });
    for (const seat of this.members.values()) seat.id = this.game.humanSeats[seat.id];
    this.interval = setInterval(() => {
      if (this.game?.tick()) this.sync();
    }, 240);
    this.sync();
  }
  sync() {
    if (this.closed) return;
    const people = [this.person, ...Array.from(this.members.values(), (s) => s.person)];
    const state = (id) =>
      this.game
        ? this.game.view(id)
        : { phase: 'lobby', people, id, settings: this.settings, interrupted: this.interrupted };
    this.render(state(this.game?.humanSeats[0] ?? 0));
    for (const [conn, seat] of this.members)
      if (conn.open) conn.send(state(this.game ? seat.id : people.indexOf(seat.person)));
    if (this.game?.winner) clearInterval(this.interval);
  }
  rematch() {
    if (!this.host || !this.game?.winner) return;
    this.game = null;
    if (this.quickMode) this.start();
    else this.sync();
  }
  move(msg) {
    if (this.closed) return;
    if (this.host) {
      if (this.game?.act(this.game.humanSeats[0], msg)) this.sync();
    } else if (this.channel?.open) this.channel.send(msg);
  }
  fail(reason) {
    if (this.closed) return;
    this.close();
    this.onError(reason);
  }
  close() {
    this.closed = true;
    clearTimeout(this.timeout);
    clearInterval(this.interval);
    this.peer?.destroy();
  }
}
function validView(v) {
  if (!v || !Number.isInteger(v.id) || v.id < 0 || v.id > 15) return false;
  if (v.phase === 'lobby')
    return (
      validSettings(v.settings) &&
      Array.isArray(v.people) &&
      v.people.length <= v.settings.size &&
      !!v.people[v.id]
    );
  if (
    !Number.isInteger(v.round) ||
    !Array.isArray(v.roster) ||
    !choices.size.includes(v.roster.length) ||
    (v.phase !== 'end' && !choices[v.phase]?.includes?.(v.duration)) ||
    !v.roster.every((r) => roles.includes(r)) ||
    !Number.isFinite(v.remaining)
  )
    return false;
  return (
    ['night', 'day', 'vote', 'end'].includes(v.phase) &&
    Array.isArray(v.players) &&
    v.players.length === v.roster.length &&
    v.id < v.players.length &&
    v.players.every((p, i) => p?.id === i && (p.role === null || roles.includes(p.role))) &&
    roles.includes(v.players[v.id].role) &&
    ['logs', 'targets', 'marked', 'dousing', 'info'].every((k) => Array.isArray(v[k]))
  );
}
