import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  autoAdvanceTurn,
  callLiar,
  createLiarDeck,
  getActiveCardHolders,
  GameRuleError,
  isForcedCall,
  isLiarCard,
  playCards,
  startGame,
  toPrivatePlayerState,
  toPublicGameState,
  toPublicPlayers,
  type Card,
  type EngineResult,
  type GameEvent,
  type GameState,
  type PlayerInput,
  type RoomState
} from "@rrld/shared";

export const SOLO_HUMAN_ID = "human";
export const SOLO_BOT_IDS = ["bot-1", "bot-2", "bot-3"] as const;
export const SOLO_BOT_NAMES = ["Rook", "Vale", "Flint"] as const;

const SOLO_EVENT_LIMIT = 80;
const BOT_MIN_DELAY_MS = 1350;
const BOT_DELAY_SPREAD_MS = 850;
const BOT_SPECTATOR_MIN_DELAY_MS = 2400;
const BOT_SPECTATOR_DELAY_SPREAD_MS = 1100;
const SOLO_POST_CHALLENGE_ACTION_LOCK_MS = 6500;
const FAST_FORWARD_BOT_MIN_DELAY_MS = 420;
const FAST_FORWARD_BOT_DELAY_SPREAD_MS = 280;
const DECK = createLiarDeck();

export type SoloTurnPhase = "idle" | "humanTurn" | "botThinking" | "resolvingChallenge" | "spectating" | "gameOver";
export type SoloBotId = (typeof SOLO_BOT_IDS)[number];

export interface BotPersonality {
  id: SoloBotId;
  name: string;
  style: "cautious" | "aggressive" | "balanced";
  challengeBase: number;
  lowHandBonus: number;
  largeClaimBonus: number;
  twoCardChance: number;
  truthfulBias: number;
}

export interface SoloSchedulerState {
  phase: SoloTurnPhase;
  botId?: string;
  botName?: string;
  nextActionAt?: number;
  fastForward: boolean;
  blockedReason?: "actionLock" | "presentation" | "pageHidden";
}

export type SoloBotIntent = BotAction & {
  botId: string;
  botName: string;
  personality: BotPersonality["id"];
};

export const BOT_PERSONALITIES: Record<SoloBotId, BotPersonality> = {
  "bot-1": {
    id: "bot-1",
    name: SOLO_BOT_NAMES[0],
    style: "aggressive",
    challengeBase: 0.42,
    lowHandBonus: 0.22,
    largeClaimBonus: 0.16,
    twoCardChance: 0.54,
    truthfulBias: 0.64
  },
  "bot-2": {
    id: "bot-2",
    name: SOLO_BOT_NAMES[1],
    style: "cautious",
    challengeBase: 0.2,
    lowHandBonus: 0.18,
    largeClaimBonus: 0.1,
    twoCardChance: 0.28,
    truthfulBias: 0.88
  },
  "bot-3": {
    id: "bot-3",
    name: SOLO_BOT_NAMES[2],
    style: "balanced",
    challengeBase: 0.32,
    lowHandBonus: 0.28,
    largeClaimBonus: 0.14,
    twoCardChance: 0.44,
    truthfulBias: 0.72
  }
};

export interface SoloSnapshot {
  gameState: GameState | null;
  room: RoomState | null;
  privateState: ReturnType<typeof toPrivatePlayerState> | null;
  events: GameEvent[];
  error: string | null;
}

export interface SoloController extends SoloSnapshot {
  scheduler: SoloSchedulerState;
  fastForward: boolean;
  start: (name?: string) => void;
  playSelectedCards: (cardIds: string[]) => boolean;
  callLiar: () => boolean;
  restart: () => void;
  exit: () => void;
  setFastForward: (enabled: boolean) => void;
  setPresentationLocked: (locked: boolean) => void;
  clearError: () => void;
}

export type BotAction = { type: "call" } | { type: "play"; cardIds: string[] };

export function useSoloGame(paused = false): SoloController {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState(0);
  const [fastForward, setFastForward] = useState(false);
  const [presentationLocked, setPresentationLocked] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => (typeof document === "undefined" ? true : document.visibilityState !== "hidden"));
  const [scheduler, setScheduler] = useState<SoloSchedulerState>({ phase: "idle", fastForward: false });
  const gameRef = useRef<GameState | null>(gameState);
  const humanNameRef = useRef("You");
  const pausedAt = useRef<number | null>(null);
  const botPlan = useRef<{ state: GameState; fastForward: boolean; due: number } | null>(null);

  // Replace the current state synchronously. A queued timeout or second tap on the
  // same frame must never play the same turn twice, including after a rematch.
  const commit = useCallback((state: GameState | null) => {
    gameRef.current = state;
    pausedAt.current = null;
    setGameState(state);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }
    const handleVisibility = () => setPageVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const applyResult = useCallback((result: EngineResult) => {
    commit(result.state);
    setEvents((current) => [...current, ...result.events].slice(-SOLO_EVENT_LIMIT));
    setError(null);
  }, [commit]);

  const start = useCallback(
    (name?: string) => {
      const displayName = sanitizeSoloName(name);
      humanNameRef.current = displayName;
      try {
        const result = startGame(createSoloPlayers(displayName));
        setSessionId((current) => current + 1);
        commit(result.state);
        setFastForward(false);
        setPresentationLocked(false);
        setEvents(result.events);
        setError(null);
      } catch (caught) {
        setError(errorMessage(caught));
      }
    },
    [commit]
  );

  const restart = useCallback(() => {
    start(humanNameRef.current);
  }, [start]);

  const exit = useCallback(() => {
    commit(null);
    setPresentationLocked(false);
    setEvents([]);
    setError(null);
    setFastForward(false);
    setSessionId((current) => current + 1);
  }, [commit]);

  const playSelectedCards = useCallback(
    (cardIds: string[]) => {
      const current = gameRef.current;
      if (paused || presentationLocked || !pageVisible || !current || current.currentTurnPlayerId !== SOLO_HUMAN_ID) {
        return false;
      }
      try {
        applyResult(playCards(current, SOLO_HUMAN_ID, cardIds));
        return true;
      } catch (caught) {
        setError(errorMessage(caught));
        return false;
      }
    },
    [applyResult, paused, presentationLocked, pageVisible]
  );

  const callLiarForHuman = useCallback(() => {
    const current = gameRef.current;
    if (paused || presentationLocked || !pageVisible || !current || current.currentTurnPlayerId !== SOLO_HUMAN_ID) {
      return false;
    }
    try {
      applyResult(applySoloChallengeLock(callLiar(current, SOLO_HUMAN_ID)));
      return true;
    } catch (caught) {
      setError(errorMessage(caught));
      return false;
    }
  }, [applyResult, paused, presentationLocked, pageVisible]);

  useEffect(() => {
    const now = Date.now();
    const phase = getSoloTurnPhase(gameState, presentationLocked, pageVisible, now);
    if (!gameState || gameState.phase !== "playing" || !gameState.currentTurnPlayerId) {
      botPlan.current = null;
      setScheduler({ phase, fastForward });
      return;
    }

    const playerId = gameState.currentTurnPlayerId;
    const bot = isSoloBotId(playerId) ? BOT_PERSONALITIES[playerId] : undefined;
    const status = { phase, fastForward, botId: bot?.id, botName: bot?.name };
    const lockedFor = (gameState.actionsLockedUntil ?? 0) - now;
    const blocked = paused || !pageVisible || presentationLocked;
    if (blocked || lockedFor > 0) {
      // The next hand is dealt behind the result panel. Start its clock when
      // playable. Help, history and hidden tabs also freeze both sides equally.
      pausedAt.current ??= lockedFor > 0 ? gameState.turnStartedAt : now;
      setScheduler({
        ...status,
        blockedReason: !pageVisible ? "pageHidden" : lockedFor > 0 ? "actionLock" : "presentation"
      });
      if (blocked) return;
    }

    if (pausedAt.current !== null) {
      const since = pausedAt.current;
      const resume = () => {
        if (gameRef.current !== gameState) return;
        const elapsed = Math.max(0, Date.now() - since);
        const resumed = {
          ...gameState,
          turnStartedAt: gameState.turnStartedAt + elapsed,
          turnEndsAt: gameState.turnEndsAt + elapsed
        };
        const plan = botPlan.current;
        if (plan?.state === gameState) {
          botPlan.current = { ...plan, state: resumed, due: plan.due + elapsed };
        }
        commit(resumed);
      };
      if (lockedFor > 0) {
        const wake = window.setTimeout(resume, lockedFor);
        return () => window.clearTimeout(wake);
      }
      resume();
      return;
    }

    let due = gameState.turnEndsAt;
    if (bot) {
      if (botPlan.current?.state !== gameState || botPlan.current.fastForward !== fastForward) {
        botPlan.current = { state: gameState, fastForward, due: now + getSoloBotDelayMs(gameState, Math.random, now, fastForward) };
      }
      due = botPlan.current.due;
    }
    setScheduler({ ...status, nextActionAt: due });
    const timeout = window.setTimeout(() => {
      if (gameRef.current !== gameState || document.visibilityState === "hidden") return;
      try {
        const result = bot ? runBotTurn(gameState, playerId, Math.random, events) : autoAdvanceTurn(gameState);
        applyResult(applySoloChallengeLock(result));
      } catch (caught) {
        setError(errorMessage(caught));
      }
    }, Math.max(0, due - now));
    return () => window.clearTimeout(timeout);
  }, [applyResult, commit, events, fastForward, gameState, pageVisible, paused, presentationLocked]);

  const room = useMemo(() => (gameState ? createSoloRoom(gameState, sessionId) : null), [gameState, sessionId]);
  const privateState = useMemo(() => (gameState ? toPrivatePlayerState(gameState, SOLO_HUMAN_ID) : null), [gameState]);

  return {
    gameState,
    room,
    privateState,
    events,
    error,
    scheduler,
    fastForward,
    start,
    playSelectedCards,
    callLiar: callLiarForHuman,
    restart,
    exit,
    setFastForward,
    setPresentationLocked,
    clearError: () => setError(null)
  };
}

export function createSoloPlayers(humanName = "You"): PlayerInput[] {
  return [
    { id: SOLO_HUMAN_ID, name: sanitizeSoloName(humanName) },
    ...SOLO_BOT_IDS.map((id, index) => ({ id, name: SOLO_BOT_NAMES[index] }))
  ];
}

export function createSoloRoom(state: GameState, sessionId = 0): RoomState {
  const roomPlayers = createSoloPlayers(state.players.find((player) => player.id === SOLO_HUMAN_ID)?.name ?? "You").map((player) => ({
    id: player.id,
    connected: true,
    isHost: player.id === SOLO_HUMAN_ID
  }));

  return {
    code: `SOLO-${sessionId}`,
    hostId: SOLO_HUMAN_ID,
    phase: state.phase,
    players: toPublicPlayers(state, roomPlayers),
    game: toPublicGameState(state),
    you: {
      playerId: SOLO_HUMAN_ID,
      reconnectToken: `solo-${sessionId}`
    }
  };
}

export function runBotTurn(state: GameState, botId: string, rng: () => number = Math.random, events: readonly GameEvent[] = []): EngineResult {
  const action = chooseBotAction(state, botId, rng, events);
  if (action.type === "call") {
    return callLiar(state, botId, { rng });
  }
  return playCards(state, botId, action.cardIds);
}

export function getSoloBotDelayMs(state: GameState, rng: () => number = Math.random, now = Date.now(), fastForward = false): number {
  const human = state.players.find((player) => player.id === SOLO_HUMAN_ID);
  const humanIsSpectating = Boolean(human?.eliminated);
  const baseDelay = fastForward ? FAST_FORWARD_BOT_MIN_DELAY_MS : humanIsSpectating ? BOT_SPECTATOR_MIN_DELAY_MS : BOT_MIN_DELAY_MS;
  const spread = fastForward ? FAST_FORWARD_BOT_DELAY_SPREAD_MS : humanIsSpectating ? BOT_SPECTATOR_DELAY_SPREAD_MS : BOT_DELAY_SPREAD_MS;
  const lockedDelay = Math.max(0, (state.actionsLockedUntil ?? 0) - now + 120);
  // lastChallenge is retained for the whole match. The lock already covers
  // the reveal, so it must not add another wait on subsequent turns.
  const seat = state.currentTurnPlayerId;
  const style = seat && isSoloBotId(seat) ? BOT_PERSONALITIES[seat].style : undefined;
  const hesitation = fastForward ? 0 : isForcedCall(state) ? -250 : style === "cautious" ? 180 : style === "aggressive" ? -100 : 0;
  const thinkingDelay = baseDelay + Math.round(rng() * spread) + hesitation;

  return Math.max(thinkingDelay, lockedDelay);
}

export function getSoloTurnPhase(state: GameState | null, presentationLocked = false, pageVisible = true, now = Date.now()): SoloTurnPhase {
  if (!state) {
    return "idle";
  }
  if (state.phase === "gameOver") {
    return "gameOver";
  }
  if (presentationLocked || !pageVisible || Boolean(state.actionsLockedUntil && state.actionsLockedUntil > now)) {
    return "resolvingChallenge";
  }
  if (state.currentTurnPlayerId === SOLO_HUMAN_ID) {
    return "humanTurn";
  }
  const human = state.players.find((player) => player.id === SOLO_HUMAN_ID);
  return human?.eliminated ? "spectating" : "botThinking";
}

function applySoloChallengeLock(result: EngineResult): EngineResult {
  if (!result.state.lastChallenge || !result.events.some((event) => event.kind === "challenge")) {
    return result;
  }
  return {
    ...result,
    state: {
      ...result.state,
      actionsLockedUntil: Date.now() + SOLO_POST_CHALLENGE_ACTION_LOCK_MS
    }
  };
}

// A show of cards is the only evidence that can change a player's reputation.
// Keep a short memory. An unchecked claim is neither a lie nor a verified play.
function reputation(playerId: string, events: readonly GameEvent[]): number {
  let weight = 0.11;
  let suspicion = 0;
  for (let i = events.length - 1; i >= 0 && weight > 0.02; i--) {
    const reveal = events[i].animation;
    if (reveal?.kind !== "challenge" || reveal.accusedId !== playerId) continue;
    suspicion += reveal.liarCardIds.length ? weight : -weight;
    weight *= 0.55;
  }
  return suspicion;
}

export function chooseBotAction(
  state: GameState,
  botId: string,
  rng: () => number = Math.random,
  events: readonly GameEvent[] = []
): BotAction {
  const bot = state.players.find((player) => player.id === botId);
  if (!bot) throw new GameRuleError("Bot is not seated.");
  if (isForcedCall(state)) return { type: "call" };

  const profile = isSoloBotId(botId) ? BOT_PERSONALITIES[botId] : BOT_PERSONALITIES["bot-3"];
  const honest = (card: Card) => !isLiarCard(card, state.tableRank);
  const matches = bot.hand.filter(honest);
  const offRank = bot.hand.filter((card) => !honest(card));
  const headsUp = getActiveCardHolders(state).length === 2;
  const canFinishCleanly = offRank.length === 0 && matches.length <= 3;

  // With two card holders the last play forces a challenge. A clean finish
  // guarantees the caller takes the risk, even if the previous play looked dubious.
  if (headsUp && canFinishCleanly) return play(matches);

  const previous = state.previousPlay;
  if (previous) {
    if (headsUp && bot.hand.length === 1) return { type: "call" };
    // Count only public quantities and cards this seat saw in its original hand.
    // The rank of a face-down card is never used to decide whether to challenge it.
    const accused = state.players.find((player) => player.id === previous.playerId);
    if (!accused) throw new GameRuleError("Previous player is not seated.");
    const claimSize = previous.cards.length;
    const ownPlays = state.pile.filter((play) => play.playerId === botId).flatMap((play) => play.cards);
    const unseenMatches = DECK.filter(honest).length - matches.length - ownPlays.filter(honest).length;
    const unseenCount = DECK.length - bot.hand.length - ownPlays.length;
    const expectedMatches = (accused.hand.length + claimSize) * unseenMatches / unseenCount;
    const stretch = claimSize - expectedMatches;
    const lowHand = bot.hand.length <= 2 ? profile.lowHandBonus : 0;
    const pressure = matches.length === 0 ? 0.11 : canFinishCleanly ? -0.12 : 0;
    const risk = 0.3 * (1 / accused.revolver.length - 1 / bot.revolver.length);
    const chance = profile.challengeBase + profile.largeClaimBonus * (claimSize - 1) +
      stretch * 0.09 + lowHand + pressure + risk + reputation(accused.id, events);
    if (rng() < Math.min(0.94, Math.max(0.04, chance))) return { type: "call" };
  }

  if (canFinishCleanly) return play(matches);
  const bluffing = !matches.length || (offRank.length > 0 && rng() >= profile.truthfulBias);
  const pool = bluffing ? offRank : matches;
  // Don't end a heads-up round on a guaranteed losing bluff if a smaller play is legal.
  const limit = headsUp && bluffing ? Math.max(1, bot.hand.length - 1) : 3;
  let count = 1;
  while (count < Math.min(limit, pool.length, 3) && rng() < profile.twoCardChance) count++;
  return play(pool.slice(0, count));
}

function play(cards: Card[]): BotAction {
  return { type: "play", cardIds: cards.map((card) => card.id) };
}

function isSoloBotId(playerId: string): playerId is SoloBotId {
  return SOLO_BOT_IDS.includes(playerId as SoloBotId);
}

function sanitizeSoloName(name?: string) {
  const trimmed = name?.trim();
  return trimmed ? trimmed.slice(0, 18) : "You";
}

function errorMessage(caught: unknown) {
  return caught instanceof Error ? caught.message : "Solo demo action failed.";
}
