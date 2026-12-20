import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  DoorOpen,
  Flame,
  History,
  HelpCircle,
  Mic,
  MicOff,
  Play,
  Radio,
  RefreshCcw,
  Shield,
  Timer,
  Users,
  Volume2,
  VolumeX
} from "lucide-react";
import { lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { Card, GameEvent, PrivatePlayerState, PublicPlayer, RoomState, RouletteKind } from "@rrld/shared";
import { LanguageSwitch, Welcome } from "./Welcome";
import { isLiarCard } from "@rrld/shared";
const BarScene = lazy(() => import("./BarScene").then(scene => ({default:scene.BarScene})));
import {
  getChallengeKey,
  maskSuspenseEvents,
  roulettePendingLabel,
  roulettePendingReadout,
  rouletteResultLabel,
  rouletteResultReadout,
  type BarSceneHandle,
  type RouletteDisplayPhase,
  type RouletteSpoilerState
} from "./animationTypes";
import { RulesOverlay } from "./RulesOverlay";
import { SOLO_HUMAN_ID, useSoloGame, type SoloSchedulerState } from "./soloGame";
import { useAnimationDirector } from "./useAnimationDirector";
import { useTableAudio } from "./useTableAudio";
import { useVoiceChat, type VoiceClientState, type VoicePeerAudioStatus } from "./useVoiceChat";
import { t, useLanguage } from "./i18n";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? "http://localhost:3001" : window.location.origin);
const STATIC_SOLO_ONLY = import.meta.env.VITE_STATIC_SOLO_ONLY === "true";
const SESSION_KEY = "rrld-session";
const RULES_DISMISSED_KEY = "rrld-rules-dismissed";
const SOUND_ENABLED_KEY = "rrld-table-sounds-enabled";
const CHALLENGE_RESULT_DISPLAY_MS = 3800;
const SOLO_CHALLENGE_RESULT_DISPLAY_MS = 2400;
const AUTO_START_PARAM = "autostart";

type CockpitPhase = "entry" | "lobby" | "playing" | "challenge" | "roulette" | "gameOver";
type PlayMode = "entry" | "online" | "solo";
type PendingOnlineAction = { type: "create"; name: string } | { type: "join"; name: string; roomCode: string };
type TableQuoteTone = "thinking" | "play" | "challenge" | "roulette" | "winner";

interface TableQuote {
  playerId: string;
  speaker: string;
  text: string;
  tone: TableQuoteTone;
}

interface SavedSession {
  roomCode: string;
  playerId: string;
  reconnectToken: string;
}

export function App() {
  const [language] = useLanguage();
  const [playMode, setPlayMode] = useState<PlayMode>("entry");
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineRoom, setOnlineRoom] = useState<RoomState | null>(null);
  const [onlinePrivateState, setOnlinePrivateState] = useState<PrivatePlayerState | null>(null);
  const [onlineEvents, setOnlineEvents] = useState<GameEvent[]>([]);
  const [pendingOnlineAction, setPendingOnlineAction] = useState<PendingOnlineAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connectionLabel, setConnectionLabel] = useState("Choose mode");
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [dismissedChallengeKey, setDismissedChallengeKey] = useState<string | undefined>(undefined);
  const [rouletteSpoiler, setRouletteSpoiler] = useState<RouletteSpoilerState>({ displayPhase: "hidden", resultUiUnlocked: false });
  const [lockNow, setLockNow] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(() => readSoundPreference());
  const [tableQuote, setTableQuote] = useState<TableQuote | null>(null);
  const sceneRef = useRef<BarSceneHandle | null>(null);
  const currentChallengeKeyRef = useRef<string | undefined>(undefined);
  const pendingOnlineActionRef = useRef<PendingOnlineAction | null>(null);
  const lastEventSoundIdRef = useRef<string | undefined>(undefined);
  const lastChallengeSoundKeyRef = useRef<string | undefined>(undefined);
  const lastResultSoundKeyRef = useRef<string | undefined>(undefined);
  const lastQuoteKeyRef = useRef<string | undefined>(undefined);
  const lastQuoteSoundKeyRef = useRef<string | undefined>(undefined);
  const lastThinkingQuoteKeyRef = useRef<string | undefined>(undefined);
  const lastQuoteAtRef = useRef(0);
  const autoStartedRef = useRef(false);
  const [leaving, setLeaving] = useState(false);
  const exitDialog = useRef<HTMLDialogElement>(null);
  const paused = playMode === "solo" && (rulesOpen || leaving || historyOpen);
  const solo = useSoloGame(paused);
  const tableAudio = useTableAudio(soundEnabled);

  useEffect(() => {
    if (!STATIC_SOLO_ONLY && readSavedSession()) {
      setPlayMode("online");
    }
  }, []);

  useEffect(() => {
    pendingOnlineActionRef.current = pendingOnlineAction;
  }, [pendingOnlineAction]);

  useEffect(() => {
    if (!STATIC_SOLO_ONLY || playMode !== "entry") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (!autoStartedRef.current && (params.get(AUTO_START_PARAM) === "1" || params.get(AUTO_START_PARAM) === "true")) {
      autoStartedRef.current = true;
      startSolo();
    }
  }, [playMode]);

  useEffect(() => {
    if (playMode !== "online") {
      setConnectionLabel(playMode === "solo" ? "Solo Demo" : "Choose mode");
      setSocket(null);
      return;
    }

    setConnectionLabel("Connecting");
    const nextSocket = io(SERVER_URL, {
      transports: ["websocket", "polling"]
    });

    nextSocket.on("connect", () => {
      setConnectionLabel("Online");
      const saved = pendingOnlineActionRef.current ? undefined : readSavedSession();
      if (saved) {
        nextSocket.emit("room:reconnect", saved);
      }
    });
    nextSocket.on("disconnect", () => setConnectionLabel("Offline"));
    nextSocket.on("room:state", (payload: RoomState) => {
      setOnlineRoom(payload);
      if (payload.you) {
        writeSavedSession({
          roomCode: payload.code,
          playerId: payload.you.playerId,
          reconnectToken: payload.you.reconnectToken
        });
      }
    });
    nextSocket.on("game:privateState", (payload: PrivatePlayerState) => {
      setOnlinePrivateState(payload);
      setSelectedCardIds((current) => current.filter((id) => payload.hand.some((card) => card.id === id)));
    });
    nextSocket.on("game:eventLog", (payload: GameEvent[]) => setOnlineEvents(payload));
    nextSocket.on("game:error", (payload: { message: string }) => {
      if (payload.message === "Reconnect token was not accepted." || payload.message === "Room not found.") {
        clearSavedSession();
        setOnlineRoom(null);
        setOnlinePrivateState(null);
        setOnlineEvents([]);
      }
      setError(payload.message);
      window.setTimeout(() => setError(null), 3500);
    });
    nextSocket.on("room:closed", () => {
      clearSavedSession();
      setOnlineRoom(null);
      setOnlinePrivateState(null);
      setOnlineEvents([]);
      setPlayMode("entry");
    });

    setSocket(nextSocket);
    return () => {
      nextSocket.disconnect();
    };
  }, [playMode]);

  useEffect(() => {
    if (playMode !== "online" || !socket?.connected || !pendingOnlineAction) {
      return;
    }

    if (pendingOnlineAction.type === "create") {
      socket.emit("room:create", { name: pendingOnlineAction.name });
    } else {
      socket.emit("room:join", { name: pendingOnlineAction.name, roomCode: pendingOnlineAction.roomCode.trim().toUpperCase() });
    }
    setPendingOnlineAction(null);
  }, [connectionLabel, pendingOnlineAction, playMode, socket]);

  useEffect(() => {
    if (solo.error) {
      setError(solo.error);
      const timeout = window.setTimeout(() => {
        solo.clearError();
        setError(null);
      }, 3500);
      return () => window.clearTimeout(timeout);
    }
  }, [solo.error]);

  const room = playMode === "solo" ? solo.room : onlineRoom;
  const privateState = playMode === "solo" ? solo.privateState : onlinePrivateState;
  const events = playMode === "solo" ? solo.events : onlineEvents;
  const isSoloMode = playMode === "solo";
  const soloScheduler = solo.scheduler;

  const myPlayerId = room?.you?.playerId;
  const publicPlayers = (room?.players ?? []) as PublicPlayer[];
  const me = publicPlayers.find((player) => player.id === myPlayerId);
  const game = room?.game;
  const connectedCount = publicPlayers.filter(player => player.connected).length;
  const isHost = Boolean(myPlayerId && room?.hostId === myPlayerId);
  const isMyTurn = Boolean((isSoloMode || connectionLabel === "Online") && game?.currentTurnPlayerId && game.currentTurnPlayerId === myPlayerId);
  const humanEliminated = Boolean(isSoloMode && publicPlayers.find((player) => player.id === SOLO_HUMAN_ID)?.eliminated);
  const { voice, joinVoice, leaveVoice, toggleMute, resetVoice, retryAudioPlayback, testSpeaker, testMicLoopback } = useVoiceChat(isSoloMode ? null : socket, room, myPlayerId);
  const sceneVoiceStates = useMemo(
    () =>
      Object.fromEntries(
        voice.peers.map((peer) => [
          peer.playerId,
          {
            connected: peer.connected,
            muted: peer.muted,
            speaking: peer.speaking
          }
        ])
      ),
    [voice.peers]
  );

  const previousPlayer = publicPlayers.find((player) => player.id === game?.previousPlay?.playerId);
  const winner = publicPlayers.find((player) => player.id === game?.winnerId);
  const hasPlayableSoloCard = Boolean(isSoloMode && isMyTurn && privateState?.hand.length && selectedCardIds.length === 0);
  const currentChallengeKey = useMemo(() => getChallengeKey(game?.lastChallenge), [game?.lastChallenge]);
  currentChallengeKeyRef.current = currentChallengeKey;
  const serverActionsLocked = Boolean(game?.actionsLockedUntil && game.actionsLockedUntil > lockNow);
  const sceneResultUnlocked = Boolean(rouletteSpoiler.resultUiUnlocked && rouletteSpoiler.challengeKey === currentChallengeKey);
  // A lost WebGL context cannot be allowed to lock a turn forever.
  const sceneStillResolving = rouletteSpoiler.challengeKey === currentChallengeKey && rouletteSpoiler.displayPhase !== "hidden" && rouletteSpoiler.displayPhase !== "revealed"
    && lockNow < (game?.actionsLockedUntil ?? 0) + 3600;
  const resultConcealed = Boolean(game?.lastChallenge && !sceneResultUnlocked && (serverActionsLocked || sceneStillResolving));
  const concealedEliminatedPlayerId = resultConcealed ? game?.lastChallenge?.eliminatedPlayerId : undefined;
  const showChallengePanel = Boolean(game?.lastChallenge && game.actionsLockedUntil && lockNow < game.actionsLockedUntil + 8500 && dismissedChallengeKey !== currentChallengeKey && (game.phase !== "gameOver" || resultConcealed));
  const challengeVisualActive = showChallengePanel || resultConcealed;
  const controlsBlocked = Boolean(game && (challengeVisualActive || serverActionsLocked));
  const canPlay = Boolean(!paused && !controlsBlocked && isMyTurn && game?.phase === "playing" && !game.forcedCall && (selectedCardIds.length > 0 || hasPlayableSoloCard));
  const canCall = Boolean(!paused && !controlsBlocked && isMyTurn && game?.phase === "playing" && game.previousPlay);
  const visibleWinner = resultConcealed ? undefined : winner;
  const showEndGameActions = Boolean(game?.phase === "gameOver" && !resultConcealed);
  const cockpitPhase = room ? getCockpitPhase(room, game, resultConcealed, showEndGameActions, challengeVisualActive) : "entry";
  const bottomStatusLine = getBottomStatusLine({
    game,
    controlsBlocked,
    isMyTurn,
    isSoloMode,
    soloScheduler,
    humanEliminated
  });
  const actionHint = getActionHint({
    game,
    isMyTurn,
    canPlay,
    canCall,
    controlsBlocked,
    selectedCount: selectedCardIds.length,
    isSoloMode,
    soloScheduler,
    humanEliminated
  });

  // The engine deals immediately. Keep the last visible hand, pile and seat
  // counters in place until the challenge has played out on this device.
  const deal = useRef<{ room: string; players: PublicPlayer[]; cards: Card[]; pile: number } | undefined>(undefined);
  useEffect(() => {
    if (!room?.game) deal.current = undefined;
    else if (!challengeVisualActive && room.phase === "playing") {
      deal.current = { room: room.code, players: publicPlayers, cards: privateState?.hand ?? [], pile: room.game.pileCount };
    }
  }, [room, publicPlayers, privateState, challengeVisualActive]);
  const lastDeal = challengeVisualActive && deal.current?.room === room?.code ? deal.current : undefined;
  const scenePlayers = resultConcealed && lastDeal ? lastDeal.players : publicPlayers;
  const scenePile = lastDeal?.pile ?? game?.pileCount ?? 0;

  const sortedEvents = useMemo(() => [...events].reverse(), [events]);
  const displayEvents = useMemo(
    () => maskSuspenseEvents(sortedEvents, resultConcealed),
    [sortedEvents, resultConcealed]
  );
  const latestEvent = displayEvents[0];
  const latestRawEvent = events[events.length - 1];

  useEffect(() => {
    if (!soundEnabled || !latestRawEvent || resultConcealed) {
      return;
    }
    if (["challenge", "roulette", "elimination"].includes(latestRawEvent.kind)) {
      return;
    }
    if (lastEventSoundIdRef.current === latestRawEvent.id) {
      return;
    }
    lastEventSoundIdRef.current = latestRawEvent.id;
    void tableAudio.playEvent(latestRawEvent);
  }, [latestRawEvent, resultConcealed, soundEnabled, tableAudio]);

  useEffect(() => {
    if (!soundEnabled || !resultConcealed || !currentChallengeKey || lastChallengeSoundKeyRef.current === currentChallengeKey) {
      return;
    }
    lastChallengeSoundKeyRef.current = currentChallengeKey;
    void tableAudio.playChallenge();
  }, [currentChallengeKey, resultConcealed, soundEnabled, tableAudio]);

  useEffect(() => {
    if (!soundEnabled || !game?.lastChallenge || !currentChallengeKey || resultConcealed || lastChallengeSoundKeyRef.current !== currentChallengeKey) {
      return;
    }
    if (lastResultSoundKeyRef.current === currentChallengeKey) {
      return;
    }
    lastResultSoundKeyRef.current = currentChallengeKey;
    void tableAudio.playRoulette(game.lastChallenge.rouletteResult);
  }, [currentChallengeKey, game?.lastChallenge, resultConcealed, soundEnabled, tableAudio]);

  useEffect(() => {
    if (!isSoloMode || !latestRawEvent) return;
    // The engine keeps lastChallenge until the following challenge. React to
    // the event at the head of the journal, never a stale result on a new play.
    const event = resultConcealed ? latestEvent : latestRawEvent;
    if (!event) return;
    const quote = event.kind === "round"
      ? getSoloResultQuote(game?.lastChallenge, currentChallengeKey, publicPlayers, resultConcealed, lastQuoteKeyRef.current)
      : getSoloEventQuote(event, publicPlayers, myPlayerId);
    if (!quote || lastQuoteKeyRef.current === quote.key) return;
    const now = Date.now();
    if (quote.quote.tone === "play" && now - lastQuoteAtRef.current < 1300) return;
    lastQuoteKeyRef.current = quote.key;
    lastQuoteAtRef.current = now;
    setTableQuote(quote.quote);
  }, [currentChallengeKey, game?.lastChallenge, isSoloMode, latestRawEvent, latestEvent, myPlayerId, publicPlayers, resultConcealed]);

  // A bubble expires even if the next turn produces no new quote.
  useEffect(() => {
    if (!tableQuote) return;
    const timeout = window.setTimeout(() => setTableQuote(null), tableQuote.tone === "thinking" ? 1400 : 2100);
    return () => window.clearTimeout(timeout);
  }, [tableQuote]);

  useEffect(() => {
    if (!tableQuote) {
      lastQuoteSoundKeyRef.current = undefined;
      return;
    }
    if (!soundEnabled || tableQuote.playerId === SOLO_HUMAN_ID) {
      return;
    }
    const quoteSoundKey = `${tableQuote.playerId}:${tableQuote.tone}:${tableQuote.text}`;
    if (lastQuoteSoundKeyRef.current === quoteSoundKey) {
      return;
    }
    lastQuoteSoundKeyRef.current = quoteSoundKey;
    void tableAudio.playCharacterVoice(tableQuote.playerId, tableQuote.speaker, tableQuote.tone);
  }, [soundEnabled, tableAudio, tableQuote]);

  useEffect(() => {
    if (!isSoloMode || resultConcealed || !soloScheduler.botId || !["botThinking", "spectating"].includes(soloScheduler.phase)) {
      return;
    }
    const player = publicPlayers.find((candidate) => candidate.id === soloScheduler.botId);
    if (!player) {
      return;
    }
    const quoteKey = `thinking:${soloScheduler.botId}:${game?.roundNumber ?? 0}:${game?.pileCount ?? 0}:${soloScheduler.phase}`;
    const now = Date.now();
    if (lastThinkingQuoteKeyRef.current === quoteKey || now - lastQuoteAtRef.current < 2400) {
      return;
    }

    const quoteTimeout = window.setTimeout(() => {
      lastThinkingQuoteKeyRef.current = quoteKey;
      lastQuoteAtRef.current = Date.now();
      setTableQuote({
        playerId: player.id,
        speaker: player.name,
        text: pickDeterministic(getSoloQuoteLines(player.id, "thinking"), quoteKey),
        tone: "thinking"
      });
    }, 520);
    return () => {
      window.clearTimeout(quoteTimeout);
    };
  }, [game?.pileCount, game?.roundNumber, isSoloMode, publicPlayers, resultConcealed, soloScheduler.botId, soloScheduler.phase]);

  useAnimationDirector({
    sceneRef,
    room,
    events,
    selectedCardIds
  });

  useEffect(() => {
    solo.setPresentationLocked(Boolean(isSoloMode && controlsBlocked));
  }, [controlsBlocked, isSoloMode, solo.setPresentationLocked]);

  useEffect(() => {
    if (!game?.actionsLockedUntil) {
      return;
    }
    setLockNow(Date.now());
    const stop = game.actionsLockedUntil + 3800;
    const interval = window.setInterval(() => {
      setLockNow(Date.now());
      if (Date.now() >= stop) window.clearInterval(interval);
    }, 160);
    return () => window.clearInterval(interval);
  }, [game?.actionsLockedUntil]);

  const handKey = privateState?.hand.map((card) => card.id).join("|") ?? "";
  useEffect(() => {
    setSelectedCardIds([]);
  }, [controlsBlocked, game?.currentTurnPlayerId, handKey]);

  useEffect(() => {
    setDismissedChallengeKey(undefined);
    setRouletteSpoiler((current) => {
      if (!currentChallengeKey) {
        return { displayPhase: "hidden", resultUiUnlocked: false };
      }
      if (current.challengeKey === currentChallengeKey) {
        return current;
      }
      return { challengeKey: currentChallengeKey, displayPhase: "hidden", resultUiUnlocked: false };
    });
  }, [currentChallengeKey]);

  useEffect(() => {
    if (!currentChallengeKey || !showChallengePanel || resultConcealed) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setDismissedChallengeKey(currentChallengeKey);
    }, isSoloMode ? SOLO_CHALLENGE_RESULT_DISPLAY_MS : CHALLENGE_RESULT_DISPLAY_MS);

    return () => window.clearTimeout(timeout);
  }, [currentChallengeKey, showChallengePanel, isSoloMode, resultConcealed]);

  const handleRouletteStageChange = useCallback(
    (stage: { displayPhase: RouletteDisplayPhase; resultUiUnlocked: boolean }) => {
      setRouletteSpoiler((current) => {
        const challengeKey = currentChallengeKeyRef.current;
        if (!challengeKey) {
          return current;
        }
        return {
          challengeKey,
          displayPhase: stage.displayPhase,
          resultUiUnlocked: stage.resultUiUnlocked
        };
      });
    },
    []
  );

  useEffect(() => {
    try {
      if (room?.phase === "lobby" && window.localStorage.getItem(RULES_DISMISSED_KEY) !== "true") setRulesOpen(true);
    } catch { /* The game remains usable with browser storage disabled. */ }
  }, [room?.code, room?.phase]);

  useEffect(() => {
    if (room?.phase && room.phase !== "lobby") {
      setRulesOpen(false);
    }
  }, [room?.phase]);

  function createRoom(name: string) {
    setError(null);
    solo.exit();
    setPlayMode("online");
    setPendingOnlineAction({ type: "create", name });
  }

  function joinRoom(name: string, roomCode: string) {
    setError(null);
    solo.exit();
    setPlayMode("online");
    setPendingOnlineAction({ type: "join", name, roomCode });
  }

  function startSolo(name?: string) {
    resetOverlays();
    if(soundEnabled)void tableAudio.warm();
    leaveVoice();
    setError(null);
    clearSavedSession();
    setOnlineRoom(null);
    setOnlinePrivateState(null);
    setOnlineEvents([]);
    setPendingOnlineAction(null);
    setPlayMode("solo");
    solo.start(name);
  }

  function startRoom() {
    socket?.emit("room:start", { roomCode: room?.code });
  }

  function requestExit() {
    if (!resultConcealed && (room?.phase !== "playing" || me?.eliminated)) { leaveRoom(); return; }
    setLeaving(true);
    exitDialog.current?.showModal();
  }

  function resetOverlays() {
    setLeaving(false);
    exitDialog.current?.close();
    setHistoryOpen(false);
    setRulesOpen(false);
    setTableQuote(null);
    lastChallengeSoundKeyRef.current = undefined;
    lastResultSoundKeyRef.current = undefined;
    lastEventSoundIdRef.current = undefined;
    lastQuoteKeyRef.current = undefined;
    lastQuoteAtRef.current = 0;
    lastThinkingQuoteKeyRef.current=undefined;
  }
  function leaveRoom() {
    resetOverlays();
    if (isSoloMode) {
      solo.exit();
      setPlayMode("entry");
      setSelectedCardIds([]);
      setDismissedChallengeKey(undefined);
      setRouletteSpoiler({ displayPhase: "hidden", resultUiUnlocked: false });
      return;
    }
    if (room?.code) {
      socket?.emit("room:leave", { roomCode: room.code });
    }
    leaveVoice();
    clearSavedSession();
    setOnlineRoom(null);
    setOnlinePrivateState(null);
    setOnlineEvents([]);
    setPendingOnlineAction(null);
    setPlayMode("entry");
  }

  function restartGame() {
    resetOverlays();
    if (isSoloMode) {
      solo.restart();
      setSelectedCardIds([]);
      setDismissedChallengeKey(undefined);
      setRouletteSpoiler({ displayPhase: "hidden", resultUiUnlocked: false });
      return;
    }
    if (room?.code) {
      socket?.emit("game:restart", { roomCode: room.code });
    }
  }

  function openRules() {
    setRulesOpen(true);
  }

  function closeRules() {
    setRulesOpen(false);
    try { window.localStorage.setItem(RULES_DISMISSED_KEY, "true"); } catch {}
  }

  function toggleTableSound() {
    setSoundEnabled((current) => {
      const next = !current;
      try { window.localStorage.setItem(SOUND_ENABLED_KEY, String(next)); } catch {}
      if (next) {
        void tableAudio.warm();
      }
      return next;
    });
  }

  function playSelected() {
    if (!canPlay) {
      return;
    }
    // A quick play uses a matching card first, saving the wild for later.
    const hand = privateState?.hand ?? [];
    const quick = hand.find(card=>card.rank===game?.tableRank) ?? hand.find(card=>card.rank==="JOKER") ?? hand[0];
    const cardIdsToPlay = selectedCardIds.length ? selectedCardIds : isSoloMode && quick ? [quick.id] : [];
    if (cardIdsToPlay.length === 0) {
      return;
    }
    if (isSoloMode) {
      solo.playSelectedCards(cardIdsToPlay);
    } else {
      socket?.emit("game:playCards", { roomCode: room?.code, cardIds: cardIdsToPlay });
    }
    setSelectedCardIds([]);
  }

  function callLiar() {
    if (!canCall) {
      return;
    }
    if (isSoloMode) {
      solo.callLiar();
    } else {
      socket?.emit("game:callLiar", { roomCode: room?.code });
    }
  }

  function toggleCard(cardId: string) {
    if (paused || !isMyTurn || game?.forcedCall || controlsBlocked) {
      return;
    }

    setSelectedCardIds((current) => {
      if (current.includes(cardId)) {
        return current.filter((id) => id !== cardId);
      }
      if (current.length >= 3) {
        return current;
      }
      return [...current, cardId];
    });
  }

  useEffect(() => {
    if (leaving || rulesOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName.toLowerCase();
      if (event.key === "Escape" && historyOpen) { setHistoryOpen(false); return; }
      if (!isSoloMode || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || paused) return;
      if (tagName === "input" || tagName === "textarea" || target?.isContentEditable || target?.closest("select, dialog")) return;
      // Preserve native button activation without disabling number shortcuts after a click.
      if ((event.key === " " || event.key === "Enter") && target?.closest("button, a, summary")) return;

      if (/^[1-5]$/.test(event.key)) {
        const card=privateState?.hand[Number(event.key)-1];
        if(card)toggleCard(card.id);
        return;
      }
      if(event.key==="Escape"){setSelectedCardIds([]);return;}
      if ((event.key === "Enter" || event.key === " ") && canPlay) {
        event.preventDefault();
        playSelected();
      }

      if (event.key.toLowerCase() === "l" && canCall) {
        event.preventDefault();
        callLiar();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canCall, canPlay, isSoloMode, privateState?.hand, selectedCardIds, rulesOpen, leaving, paused, historyOpen, game]);

  const selected=(privateState?.hand??[]).filter(card=>selectedCardIds.includes(card.id));
  const bluffing=Boolean(game && selected.some(card=>isLiarCard(card,game.tableRank)));
  const visibleRank=challengeVisualActive && game?.lastChallenge?.tableRank || game?.tableRank;
  const visibleRound=challengeVisualActive && game?.lastChallenge?.roundNumber || game?.roundNumber;
  const entry= !room && STATIC_SOLO_ONLY;
  const hideNextDeal = Boolean(game?.lastChallenge && challengeVisualActive);
  const out = Boolean(me?.eliminated && !resultConcealed);
  const risk=me?.revolverRemaining??6;
  if(entry) return <main className="app-shell" data-game-ui="entry">
    <Welcome onStart={()=>startSolo()} onRules={openRules}/>
    <RulesOverlay open={rulesOpen} onClose={closeRules}/>
    {error && <div className="toast" role="alert">{t(error)}</div>}
  </main>;

  return (
    <main className="app-shell" data-game-ui={game && (game.phase !== "gameOver" || resultConcealed) ? "active" : room ? "room" : "entry"} data-screen={game?"game":room?"lobby":"online"}>
      {room && <BarScene
        ref={sceneRef}
        language={language}
        players={scenePlayers}
        tableRank={visibleRank}
        currentTurnPlayerId={challengeVisualActive ? undefined : game?.currentTurnPlayerId}
        winnerId={visibleWinner?.id}
        phase={resultConcealed ? "playing" : room.phase}
        pileCount={scenePile}
        hasChallenge={challengeVisualActive}
        resultConcealed={resultConcealed}
        concealedEliminatedPlayerId={concealedEliminatedPlayerId}
        voiceStates={sceneVoiceStates}
        localPlayerId={myPlayerId}
        localHand={lastDeal?.cards ?? privateState?.hand ?? []}
        selectedCardIds={selectedCardIds}
        actionsLocked={controlsBlocked || paused}
        soloPhase={isSoloMode ? soloScheduler.phase : undefined}
        botThinkingPlayerId={isSoloMode ? soloScheduler.botId : undefined}
        tableQuote={tableQuote}
        onLocalCardToggle={toggleCard}
        onRouletteStageChange={handleRouletteStageChange}
      />}

      <header className="topbar" data-compact={Boolean(room)}>
        <div className="brand-lockup">
          <a className="studio-link" href={`https://www.theprivilegedcompany.com/?lang=${language}`}>{t("← The Privileged Company")}</a>
          <h1>{t("Liar's Deck")}</h1>
          {room ? <span className="phase-chip">{t(phaseLabel(cockpitPhase))}</span> : null}
        </div>
        <div className="topbar-actions">
          <LanguageSwitch/>
          {game && <button className="journal-button" type="button" aria-expanded={historyOpen} title={t("History")}
            aria-label={t(isSoloMode && historyOpen?"Minimize":"History")}
            data-testid={isSoloMode?"solo-dock-toggle":"online-history"}
            onClick={() => setHistoryOpen(open => !open)}>
            <History size={18}/></button>}
          {room ? (
            <RoomHeader
              room={room}
              soundEnabled={soundEnabled}
              onLeave={requestExit}
              onRules={openRules}
              onToggleSound={toggleTableSound}
            />
          ) : null}
          {!isSoloMode && <div className="status-pill" data-status={connectionLabel.toLowerCase()}>
            <span />
            {t(connectionLabel)}
          </div>}
        </div>
      </header>

      {error ? (
        <div className="toast" role="alert">
          <AlertTriangle size={18} />
          {t(error)}
        </div>
      ) : null}

      {!room ? (
        <EntryPanel onCreate={createRoom} onJoin={joinRoom} onStartSolo={startSolo} onRules={openRules} />
      ) : (
        <section
          className="game-cockpit"
          data-phase={cockpitPhase}
          data-history-open={historyOpen}
          data-cinematic={resultConcealed || Boolean(showChallengePanel)}
          data-controls-blocked={controlsBlocked}
          data-mode={isSoloMode ? "solo" : "online"}
        >
          <section
            className="table-surface"
            aria-label={t("Game table")}
            data-challenge={challengeVisualActive}
            data-roulette-phase={rouletteSpoiler.displayPhase}
          >
            {game ? (
              <>
                <div className="round-strip">
                  <div className="rank-field" key={visibleRound}>
                    <span className="rank-tile" aria-hidden="true">{rankGlyph(visibleRank!)}</span>
                    <div><small>{t("Round")} {visibleRound}</small><strong>{t("Table")}: {t(displayRank(visibleRank!))}</strong></div>
                  </div>
                  <div className="last-play" aria-live="polite" aria-atomic="true">
                    <small data-testid="pile-count" data-pile={scenePile}>{t("Face down")} · {scenePile}</small>
                    <strong>{hideNextDeal ? t("Challenge") : previousPlayer && game.previousPlay ?
                      t(previousPlayer.name)+" · "+t(`${game.previousPlay.cardCount} card${game.previousPlay.cardCount===1?"":"s"}`)
                      : t("Opening turn")}</strong>
                  </div>
                  {paused ? <strong className="paused">{t("Paused")}</strong> :
                   <TimerBar turnEndsAt={game.turnEndsAt} turnStartedAt={game.turnStartedAt} running={game.phase === "playing" && !controlsBlocked} />}
                </div>

                {showChallengePanel ? <ChallengePanel game={game} players={publicPlayers} spoiler={rouletteSpoiler} resultConcealed={resultConcealed} /> : null}
                {visibleWinner ? (
                  <div className="winner-banner" data-testid="winner-banner">
                    <Shield size={20} />
                    {t(`${visibleWinner.name} wins the table`)}
                  </div>
                ) : null}
                {showEndGameActions ? <EndGameActions isHost={isHost} locked={paused || serverActionsLocked || connectedCount < 2} onPlayAgain={restartGame} onExit={leaveRoom} /> : null}
              </>
            ) : (
              <div className="waiting-table">
                <p className="eyebrow"><Users size={17} /> {t("Players")} · {connectedCount} / 4</p>
                <h2>{t("Room is open")}</h2>
                <ul className="roster">
                  {publicPlayers.map(player => (
                    <li key={player.id} data-connected={player.connected}>
                      <strong>{player.name}</strong>
                      <small>{!player.connected ? t("Offline") : player.isHost ? t("Host") : player.id === myPlayerId ? t("You") : t("Ready")}</small>
                    </li>
                  ))}
                </ul>
                <LobbyCommand isHost={isHost} playerCount={connectedCount} onStart={startRoom} />
              </div>
            )}
          </section>

          <aside className="voice-dock cockpit-panel" data-open={historyOpen} data-testid={isSoloMode ? "solo-dock" : "voice-dock"}>
            {!isSoloMode || historyOpen ? (
              <>
                {isSoloMode ? (
                  <SoloDemoPanel
                    scheduler={resultConcealed ? { phase: "resolvingChallenge", fastForward: solo.fastForward } : soloScheduler}
                    players={scenePlayers}
                    humanEliminated={out}
                    soundEnabled={soundEnabled}
                    onToggleSound={toggleTableSound}
                    onToggleFastForward={() => solo.setFastForward(!solo.fastForward)}
                  />
                ) : (
                  <VoicePanel
                    voice={voice}
                    disabled={!room || !myPlayerId}
                    players={publicPlayers}
                    myPlayerId={myPlayerId}
                    onJoin={joinVoice}
                    onLeave={leaveVoice}
                    onToggleMute={toggleMute}
                    onResetVoice={resetVoice}
                    onRetryAudio={retryAudioPlayback}
                    onTestSpeaker={testSpeaker}
                    onTestMicLoopback={testMicLoopback}
                  />
                )}
                <EventTicker latestEvent={latestEvent} historyOpen={historyOpen} onToggleHistory={() => setHistoryOpen(open => !open)} />
                <HistoryPanel events={displayEvents} open={historyOpen} onToggle={() => setHistoryOpen((open) => !open)} />
              </>
            ) : null}
          </aside>

          {game && !hideNextDeal && !showEndGameActions && out ? (
            <section className="bottom-action-tray spectator" inert={paused}>
              <strong>{t("Spectating")}</strong>
              {isSoloMode && <><button className="secondary-button" onClick={()=>solo.setFastForward(!solo.fastForward)}>{t(solo.fastForward?"Normal pace":"Fast forward")}</button>
              <button className="primary-button" onClick={restartGame}>{t("Play again")}</button></>}
              {!isSoloMode && <button className="secondary-button" onClick={leaveRoom}>{t("Exit")}</button>}
            </section>
          ) : game && game.phase !== "gameOver" ? (
            <section className="bottom-action-tray" inert={paused} data-testid="bottom-action-tray" data-turn={isMyTurn} hidden={hideNextDeal}>

              <div className="bottom-status">
                <strong aria-live="polite">{t(bottomStatusLine)}</strong>
                <span data-danger={risk<=2}>{t("Your risk")} · 1 / {risk}</span>
              </div>
              <Hand
                tableRank={game.tableRank}
                cards={hideNextDeal ? [] : privateState?.hand ?? []}
                selectedCardIds={selectedCardIds}
                disabled={paused || !isMyTurn || Boolean(game?.forcedCall) || controlsBlocked}
                onToggle={toggleCard}
              />
              <div className="action-cluster">
                <div className="action-row">
                  <button className="primary-button" type="button" disabled={!canPlay} onClick={playSelected} data-testid="play-selected">
                    <Play size={18} />
                    {t("Play")} {selectedCardIds.length || ""}
                  </button>
                  <button className="danger-button" type="button" disabled={!canCall} onClick={callLiar} data-testid="call-liar">
                    <Flame size={18} />
                    {t("Call bluff")}
                  </button>
                </div>
                <p className="action-hint" role="status" data-testid="action-hint" data-bluff={bluffing}>
                  {selected.length ? t(bluffing?"Bluff":"Honest play")+" · "+t(`${selected.length} card${selected.length===1?"":"s"}`) : t(actionHint)}
                </p>
              </div>
            </section>
          ) : null}

        </section>
      )}
      <RulesOverlay open={rulesOpen} onClose={closeRules} />
      <dialog className="rules-dialog" ref={exitDialog} onClose={()=>setLeaving(false)} aria-labelledby="exit-title">
        <form method="dialog" className="rules-card">
          <h2 id="exit-title">{t("Leave this game?")}</h2>
          <p>{t(isSoloMode?"Leaving ends this match.":"You will give up your seat.")}</p>
          <div className="action-row"><button type="submit" className="primary-button">{t("Keep playing")}</button>
          <button type="button" className="secondary-button" onClick={leaveRoom}>{t("Exit")}</button></div>
        </form>
      </dialog>
    </main>
  );
}

function EntryPanel({
  onCreate,
  onJoin,
  onStartSolo,
  onRules,
}: {
  onCreate: (name: string) => void;
  onJoin: (name: string, roomCode: string) => void;
  onStartSolo: (name?: string) => void;
  onRules: () => void;
}) {
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [roomCode, setRoomCode] = useState("");

  return (
    <section className="entry-grid" data-mode={mode} data-testid="entry-cockpit">
      <div className="entry-panel entry-cockpit-panel">
        <div className="entry-copy">
          <p className="eyebrow">{t("Private table")}</p>
          <h2>{t(mode === "create" ? "Host a table" : "Join a table")}</h2>
          <p>
            {t(mode === "create"
                ? "Create a room code, share it, and start once two players are seated."
                : "Enter a room code from the host and take a seat at the table.")}
          </p>
        </div>
          <div className="entry-segment" role="tablist" aria-label={t("Entry mode")}>
            <button type="button" role="tab" aria-selected={mode === "create"} data-active={mode === "create"} onClick={() => setMode("create")} data-testid="entry-mode-create">
              <Users size={17} />
              {t("Create")}</button>
            <button type="button" role="tab" aria-selected={mode === "join"} data-active={mode === "join"} onClick={() => setMode("join")} data-testid="entry-mode-join">
              <DoorOpen size={17} />
              {t("Join")}</button>
          </div>

        {mode === "create" ? (
          <form
            className="entry-form"
            onSubmit={(event) => {
              event.preventDefault();
              onCreate(name);
            }}
          >
            <label>
              {t("Name")}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={18} placeholder={t("Player name")} data-testid="create-name" />
            </label>
            <button className="primary-button" type="submit" data-testid="create-room">
              <Users size={18} />
              {t("Create room")}</button>
          </form>
        ) : (
          <form
            className="entry-form"
            onSubmit={(event) => {
              event.preventDefault();
              onJoin(name, roomCode);
            }}
          >
            <label>
              {t("Name")}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={18} placeholder={t("Player name")} data-testid="join-name" />
            </label>
            <label>
              {t("Code")}<input
                value={roomCode}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setRoomCode(event.target.value.trim().toUpperCase())}
                maxLength={5}
                placeholder="A1B2C"
                data-testid="join-code"
              />
            </label>
            <button className="primary-button" type="submit" data-testid="join-room">
              <DoorOpen size={18} />
              {t("Join room")}</button>
          </form>
        )}
        <div className="entry-shortcuts">
          <button className="text-button" type="button" onClick={() => onStartSolo(name)} data-testid="play-solo-demo"><Play size={16} />{t("Play against bots")}</button>
          <button className="text-button" type="button" onClick={onRules}><HelpCircle size={16} />{t("How to play")}</button>
        </div>
      </div>
    </section>
  );
}

function RoomHeader({
  room,
  soundEnabled,
  onLeave,
  onRules,
  onToggleSound
}: {
  room: RoomState;
  soundEnabled: boolean;
  onLeave: () => void;
  onRules: () => void;
  onToggleSound: () => void;
}) {
  const isSolo = room.code.startsWith("SOLO-");
  const showInviteCode = room.phase === "lobby" && !isSolo;

  const [copyStatus, setCopyStatus] = useState("");
  async function copyCode() {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(room.code);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Select the code to copy it.");
    }
  }

  return (
    <section className="room-header">
      <p className="eyebrow">{t("Room")}</p>
      <div className="room-code">
        {isSolo ? <span className="solo-mode-pill" data-testid="solo-mode-pill">{t("Solo Demo")}</span> : null}
        {showInviteCode ? (
          <>
            <div className="invite-code" data-testid="invite-code">
              <span>{t("Invite code")}</span>
              <strong data-testid="room-code">{room.code}</strong>
            </div>
            <button type="button" title={t("Copy room code")} aria-label={t("Copy invite code")} onClick={copyCode}>
              <Clipboard size={16} />
              <span>{t("Copy")}</span>
            </button>
          </>
        ) : null}
        <button type="button" title={t("Show rules")} aria-label={t("Show rules")} onClick={onRules} data-testid="open-rules">
          <HelpCircle size={16} />
          <span>{t("Rules")}</span>
        </button>
        <button
          type="button"
          title={t(soundEnabled ? "Mute table sounds" : "Enable table sounds")}
          aria-label={t(soundEnabled ? "Mute table sounds" : "Enable table sounds")}
          onClick={onToggleSound}
          data-testid="toggle-table-sound"
        >
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          <span>{t(soundEnabled ? "Sound" : "Muted")}</span>
        </button>
        <button type="button" title={t("Leave room")} aria-label={t("Leave room")} onClick={onLeave}>
          <DoorOpen size={16} />
          <span>{t("Exit")}</span>
        </button>
      </div>
      {showInviteCode && copyStatus ? <small role="status">{t(copyStatus)}</small> : null}
    </section>
  );
}

function LobbyCommand({ isHost, playerCount, onStart }: { isHost: boolean; playerCount: number; onStart: () => void }) {
  const ready = isHost && playerCount >= 2;
  return (
    <section className="lobby-command" data-ready={ready} data-testid="lobby-command">
      <p role="status">{t(!isHost ? "Waiting for the host to start." : playerCount < 2
        ? "Share the room code with a friend on the same network."
        : "Ready to start")}</p>
      {isHost && <button className="primary-button" type="button" disabled={!ready} onClick={onStart}>
        <Play size={18} />{t("Start")}
      </button>}
    </section>
  );
}

function SoloDemoPanel({
  scheduler,
  players,
  humanEliminated,
  soundEnabled,
  onToggleSound,
  onToggleFastForward
}: {
  scheduler: SoloSchedulerState;
  players: PublicPlayer[];
  humanEliminated: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onToggleFastForward: () => void;
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const activeBot = scheduler.botId ? players.find((player) => player.id === scheduler.botId) : undefined;
  const activeLabel = activeBot?.name ?? (scheduler.phase === "humanTurn" ? "You" : "Table");
  return (
    <section className="solo-demo-panel" data-expanded={detailsOpen} data-testid="solo-demo-panel">
      <div className="voice-panel-head">
        <div>
          <p className="eyebrow">{t("Solo Demo")}</p>
          <strong>{t(soloPhaseLabel(scheduler, activeBot?.name))}</strong>
        </div>
        <span className="voice-live-dot" data-live={scheduler.phase !== "gameOver"} />
      </div>
      <p>{t(soloPhaseDescription(scheduler, activeBot?.name))}</p>
      <div className="solo-quick-row" data-testid="solo-quick-row">
        <span>
          <small>{t("Focus")}</small>
          <strong>{t(activeLabel)}</strong>
        </span>
        <button className="secondary-button solo-sound-button" type="button" onClick={onToggleSound} data-active={soundEnabled} data-testid="solo-sound-toggle">
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          {t(soundEnabled ? "Sound on" : "Sound off")}
        </button>
        <button className="secondary-button solo-details-button" type="button" onClick={() => setDetailsOpen((open) => !open)} data-testid="solo-details-toggle">
          {t(detailsOpen ? "Hide details" : "Details")}
        </button>
      </div>
      <div className="solo-status-grid" hidden={!detailsOpen} data-testid="solo-status-grid">
        {players.map((player) => (
          <span key={player.id} data-eliminated={player.eliminated}>
            <strong>{t(player.name)}</strong>
            <small>
              {t(`${player.handCount} card${player.handCount === 1 ? "" : "s"}`)} · {t(`${player.revolverRemaining ?? 0} shot${player.revolverRemaining === 1 ? "" : "s"} left`)}
            </small>
          </span>
        ))}
      </div>
      {humanEliminated ? (
        <button
          className="secondary-button solo-fast-forward"
          type="button"
          onClick={onToggleFastForward}
          data-active={scheduler.fastForward}
          data-testid="solo-fast-forward"
        >
          <RefreshCcw size={16} />
          {t(scheduler.fastForward ? "Normal pace" : "Fast forward")}
        </button>
      ) : null}
    </section>
  );
}

function VoicePanel({
  voice,
  disabled,
  players,
  myPlayerId,
  onJoin,
  onLeave,
  onToggleMute,
  onResetVoice,
  onRetryAudio,
  onTestSpeaker,
  onTestMicLoopback
}: {
  voice: VoiceClientState;
  disabled: boolean;
  players: PublicPlayer[];
  myPlayerId?: string;
  onJoin: () => void;
  onLeave: () => void;
  onToggleMute: () => void;
  onResetVoice: () => void;
  onRetryAudio: () => void;
  onTestSpeaker: () => void;
  onTestMicLoopback: () => void;
}) {
  const connected = voice.status === "connected";
  const requesting = voice.status === "requesting";
  const activePeerCount = voice.peers.filter((peer) => peer.connected).length;
  const remotePeers = voice.peers.filter((peer) => peer.connected && peer.playerId !== myPlayerId);
  const hasBlockedAudio = Object.values(voice.peerAudioStates).includes("blocked");
  const hasStuckPeer = remotePeers.some((peer) => ["connecting", "negotiating", "ice-checking", "failed"].includes(voice.peerAudioStates[peer.playerId] ?? "connecting"));

  return (
    <section className="voice-panel" data-status={voice.status} data-testid="voice-panel">
      <div className="voice-panel-head">
        <div>
          <p className="eyebrow">{t("Voice")}</p>
          <strong>{t(connected ? "Room voice live" : "Push-to-room mic")}</strong>
        </div>
        <span className="voice-live-dot" data-live={connected} />
      </div>
      <p className="voice-status" data-testid="voice-status">
        {t(voiceStatusLabel(voice))}
        {t(connected ? ` · ${activePeerCount} in voice · ${voice.remoteAudioCount} speaker link${voice.remoteAudioCount === 1 ? "" : "s"}` : "")}
      </p>
      {connected ? (
        <div className="voice-peer-list" data-testid="voice-peer-list">
          {remotePeers.length === 0 ? <span>{t("No remote speakers yet")}</span> : null}
          {remotePeers.map((peer) => {
            const player = players.find((candidate) => candidate.id === peer.playerId);
            const status = voice.peerAudioStates[peer.playerId] ?? "connecting";
            const diagnostics = voice.peerDiagnostics[peer.playerId];
            return (
              <div className="voice-peer-row" data-audio-state={status} key={peer.playerId}>
                <span>
                  {t(player?.name ?? "Player")}
                  {diagnostics ? (
                    <small>
                      {diagnostics.signalingState ?? "new"} / {diagnostics.iceConnectionState ?? "new"}
                    </small>
                  ) : null}
                </span>
                <strong>{t(voiceAudioStatusLabel(status, diagnostics))}</strong>
              </div>
            );
          })}
        </div>
      ) : null}
      {hasBlockedAudio ? (
        <button className="voice-warning" type="button" onClick={onRetryAudio} data-testid="enable-audio">
          {t("Click to enable audio")}</button>
      ) : null}
      <div className="voice-actions">
        {connected ? (
          <button className="secondary-button" type="button" onClick={onLeave} data-testid="leave-voice">
            <Radio size={17} />
            {t("Leave")}</button>
        ) : (
          <button className="primary-button" type="button" disabled={disabled || requesting || voice.status === "unsupported"} onClick={onJoin} data-testid="join-voice">
            <Mic size={17} />
            {t(requesting ? "Requesting" : "Join")}
          </button>
        )}
        <button className="secondary-button" type="button" disabled={!connected} onClick={onToggleMute} data-testid="toggle-mute">
          {voice.muted ? <MicOff size={17} /> : <Mic size={17} />}
          {t(voice.muted ? "Unmute" : "Mute")}
        </button>
        {connected && hasStuckPeer ? (
          <button className="secondary-button" type="button" onClick={onResetVoice} data-testid="reset-voice">
            <RefreshCcw size={17} />
            {t("Reset voice")}</button>
        ) : null}
        <button className="secondary-button" type="button" onClick={onTestSpeaker} data-testid="test-speaker">
          <Volume2 size={17} />
          {t(voice.speakerTestRunning ? "Playing" : "Test speaker")}
        </button>
        <button className="secondary-button" type="button" disabled={!connected} onClick={onTestMicLoopback} data-testid="test-mic-loopback">
          <Radio size={17} />
          {t(voice.micLoopbackRunning ? "Looping" : "Test mic")}
        </button>
      </div>
    </section>
  );
}

function EventTicker({
  latestEvent,
  historyOpen,
  onToggleHistory
}: {
  latestEvent?: GameEvent;
  historyOpen: boolean;
  onToggleHistory: () => void;
}) {
  return (
    <section className="event-ticker" data-testid="event-ticker">
      <div>
        <p className="eyebrow">{t("Latest")}</p>
        <strong>{t(latestEvent?.message ?? "Waiting for the table...")}</strong>
      </div>
      <button className="secondary-button" type="button" onClick={onToggleHistory} data-testid="history-toggle">
        <History size={17} />
        {t(historyOpen ? "Hide history" : "History")}
      </button>
    </section>
  );
}

function HistoryPanel({ events, open, onToggle }: { events: GameEvent[]; open: boolean; onToggle: () => void }) {
  return (
    <section className="history-panel" data-open={open} data-testid="history-panel">
      <button className="history-panel-head" type="button" onClick={onToggle}>
        <span>{t("Full history")}</span>
        <strong>{events.length}</strong>
      </button>
      {open ? <EventLog events={events} /> : null}
    </section>
  );
}

function EndGameActions({
  locked,
  isHost,
  onPlayAgain,
  onExit
}: {
  locked: boolean;
  isHost: boolean;
  onPlayAgain: () => void;
  onExit: () => void;
}) {
  return (
    <section className="endgame-actions" aria-label={t("End game actions")} data-testid="endgame-actions">
      <div>
        <p className="eyebrow">{t("Game over")}</p>
        <h2>{t("Play another round?")}</h2>
        {!isHost ? <p>{t("Waiting for the host to restart, or you can exit the room.")}</p> : <p>{t("Start a fresh game with the same seated players, or leave the room.")}</p>}
      </div>
      <div className="endgame-buttons">
        <button className="primary-button" type="button" disabled={!isHost || locked} onClick={onPlayAgain} data-testid="play-again">
          <RefreshCcw size={18} />
          {t("Play again")}</button>
        <button className="secondary-button" type="button" onClick={onExit} data-testid="exit-room">
          <DoorOpen size={18} />
          {t("Exit")}</button>
      </div>
    </section>
  );
}

function Hand({
  tableRank, cards,
  selectedCardIds,
  disabled,
  onToggle
}: {
  tableRank: NonNullable<RoomState["game"]>["tableRank"];
  cards: Card[];
  selectedCardIds: string[];
  disabled: boolean;
  onToggle: (cardId: string) => void;
}) {
  return (
    <section className="hand" aria-label={t("Your hand")}>
      {cards.length === 0 ? <p className="empty-hand">{t("No cards in hand")}</p> : null}
      <div className="hand-cards">
        {cards.map((card,index) => (
          <button
            type="button"
            className="playing-card"
            data-match={!isLiarCard(card,tableRank)}
            data-rank={card.rank}
            aria-label={t(displayRank(card.rank))+", "+t(isLiarCard(card,tableRank)?"Bluff":"Matches the table")}
            title={t(displayRank(card.rank))+" · "+t(isLiarCard(card,tableRank)?"Bluff":"Matches the table")+" · "+(index+1)}
            data-selected={selectedCardIds.includes(card.id)}
            aria-pressed={selectedCardIds.includes(card.id)}
            disabled={disabled}
            key={card.id}
            onClick={() => onToggle(card.id)}
            data-testid={`hand-card-${card.id}`}
          >
            <span>{rankGlyph(card.rank)}</span>
            <strong>{t(displayRank(card.rank))}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}

function ChallengePanel({
  game,
  players,
  spoiler,
  resultConcealed
}: {
  game: NonNullable<RoomState["game"]>;
  players: PublicPlayer[];
  spoiler: RouletteSpoilerState;
  resultConcealed: boolean;
}) {
  const challenge = game.lastChallenge;
  if (!challenge) {
    return null;
  }

  const roulettePlayer = players.find((player) => player.id === challenge.roulettePlayerId);
  const accused = players.find((player) => player.id === challenge.accusedId);
  const caller = players.find((player) => player.id === challenge.callerId);
  const displayPhase = resultConcealed ? spoiler.displayPhase : "revealed";

  return (
    <section className="challenge-panel" data-result-unlocked={!resultConcealed} data-testid="challenge-panel" role="status">
      <div className="liar-stamp" data-lied={challenge.liarCardIds.length>0}>
        {t(challenge.liarCardIds.length?"Bluff caught":"Honest play")}
      </div>
      <div>
        <p className="eyebrow">{t("Table")} · {t(displayRank(challenge.tableRank??game.tableRank))}</p>
        <h2>
          {t(caller?.name ?? "Player")} {t("vs")} {t(accused?.name === "You" ? "you" : accused?.name ?? "Player")}
        </h2>
      </div>
      <div className="revealed-cards">
        {challenge.revealedCards.map((card) => (
          <div className="mini-card" data-liar={challenge.liarCardIds.includes(card.id)} key={card.id}>
            <span>{rankGlyph(card.rank)}</span>
            <strong>{t(displayRank(card.rank))}</strong>
          </div>
        ))}
      </div>
      <div className="roulette-result" data-lethal={!resultConcealed && challenge.rouletteResult === "LETHAL"}>
        <Flame size={18} />
        <span>
          {t(resultConcealed ? roulettePendingLabel(displayPhase, roulettePlayer?.name) : rouletteResultSentence(roulettePlayer?.name, challenge.rouletteResult))}
        </span>
      </div>
      <div
        className="toy-roulette-readout"
        data-lethal={!resultConcealed && challenge.rouletteResult === "LETHAL"}
        data-result-unlocked={!resultConcealed}
        data-testid="toy-roulette-readout"
      >
        <span />
        <strong>{t(resultConcealed ? roulettePendingReadout(displayPhase) : rouletteResultReadout(challenge.rouletteResult))}</strong>
      </div>
    </section>
  );
}

function TimerBar({ turnStartedAt, turnEndsAt, running }: { turnStartedAt: number; turnEndsAt: number; running: boolean }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!running) {
      return;
    }
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [running, turnEndsAt]);

  const total = Math.max(1, turnEndsAt - turnStartedAt);
  const remaining = Math.max(0, turnEndsAt - now);
  const percent = Math.max(0, Math.min(100, (remaining / total) * 100));
  const seconds = Math.min(Math.ceil(total / 1000), Math.ceil(remaining / 1000));

  return (
    <div className="timer-wrap" data-urgent={running && seconds<=6} title={t("Turn timer")}>
      <Timer size={16} />
      <div className="timer-track">
        <span style={{ width: `${percent}%` }} />
      </div>
      <strong>{running ? seconds+t("s") : "—"}</strong>
    </div>
  );
}

function EventLog({ events }: { events: GameEvent[] }) {
  return (
    <section className="event-log" aria-label={t("Event log")}>
      <p className="eyebrow">{t("Log")}</p>
      {events.map((event) => (
        <article key={event.id} data-kind={event.kind}>
          {t(event.message)}
        </article>
      ))}
    </section>
  );
}

function displayRank(rank: Card["rank"]): string {
  if (rank === "JOKER") {
    return "Joker";
  }
  return rank.charAt(0) + rank.slice(1).toLowerCase();
}

function rankGlyph(rank: Card["rank"]): string {
  if (rank === "KING") return "K";
  if (rank === "QUEEN") return "Q";
  if (rank === "ACE") return "A";
  return "J";
}

function voiceStatusLabel(voice: VoiceClientState): string {
  if (voice.status === "requesting") {
    return "Waiting for microphone permission";
  }
  if (voice.error) {
    return voice.error;
  }
  if (voice.status === "connected") {
    return voice.speaking ? "Speaking" : voice.muted ? "Muted" : "Connected";
  }
  if (voice.status === "unsupported") {
    return "Voice needs WebRTC and microphone support";
  }
  if (voice.status === "error") {
    return voice.error ?? "Voice could not start";
  }
  return "Voice is off";
}

function voiceAudioStatusLabel(status: VoicePeerAudioStatus, diagnostics?: VoiceClientState["peerDiagnostics"][string]): string {
  switch (status) {
    case "audio-playing":
      return "Receiving audio";
    case "speaker-linked":
      return diagnostics?.remoteTrackCount ? "Speaker linked" : "Connected, waiting";
    case "blocked":
      return "Audio blocked";
    case "silent":
      return "No voice detected";
    case "negotiating":
      return "Negotiating";
    case "ice-checking":
      return "ICE checking";
    case "failed":
      return "Failed";
    case "connecting":
    default:
      return "Connecting";
  }
}

function soloPhaseLabel(scheduler: SoloSchedulerState, botName = "Bot"): string {
  if (scheduler.phase === "humanTurn") {
    return "Your move";
  }
  if (scheduler.phase === "botThinking") {
    return `${botName} is thinking`;
  }
  if (scheduler.phase === "spectating") {
    return `${botName} is playing`;
  }
  if (scheduler.phase === "resolvingChallenge") {
    return "Resolving challenge";
  }
  if (scheduler.phase === "gameOver") {
    return "Table finished";
  }
  return "Browser-only table";
}

function soloPhaseDescription(scheduler: SoloSchedulerState, botName = "Bot"): string {
  if (scheduler.blockedReason === "pageHidden") {
    return "The demo is paused while this tab is hidden.";
  }
  if (scheduler.phase === "humanTurn") {
    return "Pick 1-3 cards or challenge the last play before the timer expires.";
  }
  if (scheduler.phase === "botThinking" || scheduler.phase === "spectating") {
    return `${botName} will act shortly. Bots wait for roulette and challenge beats before moving.`;
  }
  if (scheduler.phase === "resolvingChallenge") {
    return "Cards and LIAR are locked until the roulette result is visible.";
  }
  if (scheduler.phase === "gameOver") {
    return "Use Play again or Exit when you are ready.";
  }
  return "You are playing locally against Rook, Vale, and Flint. No server, clone, install, room code, or voice channel is needed.";
}

function getCockpitPhase(
  room: RoomState,
  game: RoomState["game"] | undefined,
  resultConcealed: boolean,
  showEndGameActions: boolean,
  challengeVisualActive: boolean
): CockpitPhase {
  if (room.phase === "lobby" || !game) {
    return "lobby";
  }
  if (resultConcealed) {
    return "roulette";
  }
  if (showEndGameActions || game.phase === "gameOver") {
    return "gameOver";
  }
  if (challengeVisualActive) {
    return "challenge";
  }
  return "playing";
}

function phaseLabel(phase: CockpitPhase): string {
  if (phase === "entry") return "Choose table";
  if (phase === "lobby") return "Lobby";
  if (phase === "challenge") return "Challenge";
  if (phase === "roulette") return "Roulette";
  if (phase === "gameOver") return "Game over";
  return "In play";
}

function getActionHint({
  game,
  isMyTurn,
  canPlay,
  canCall,
  controlsBlocked,
  selectedCount,
  isSoloMode = false,
  soloScheduler,
  humanEliminated = false
}: {
  game: RoomState["game"] | undefined;
  isMyTurn: boolean;
  canPlay: boolean;
  canCall: boolean;
  controlsBlocked: boolean;
  selectedCount: number;
  isSoloMode?: boolean;
  soloScheduler?: SoloSchedulerState;
  humanEliminated?: boolean;
}): string {
  if (!game) {
    return "Waiting for the table to start.";
  }
  if (game.phase === "gameOver") {
    return "The table is finished.";
  }
  if (controlsBlocked) {
    return isSoloMode ? "Wait for the gun result." : "Resolving LIAR challenge. Wait for the gun result.";
  }
  if (!isMyTurn) {
    if (isSoloMode && soloScheduler?.botName) {
      return humanEliminated ? `Spectating: ${soloScheduler.botName} is thinking...` : `${soloScheduler.botName} is thinking...`;
    }
    if (isSoloMode && humanEliminated) {
      return "Spectating the table. Bots will keep playing at a watchable pace.";
    }
    return "Watch the table and prepare your next bluff.";
  }
  if (game.forcedCall) {
    return canCall ? "Only you have cards. Call bluff." : "Waiting for a previous play to challenge.";
  }
  if (canPlay) {
    if (isSoloMode && selectedCount === 0) {
      return "Pick up to 3 or auto-play one card.";
    }
    return `Ready to play ${selectedCount} card${selectedCount === 1 ? "" : "s"} face down.`;
  }
  if (canCall) {
    return "Select 1-3 cards to play, or call LIAR on the last play.";
  }
  return "Select 1-3 cards from your hand.";
}

function getBottomStatusLine({
  game,
  controlsBlocked,
  isMyTurn,
  isSoloMode,
  soloScheduler,
  humanEliminated
}: {
  game: RoomState["game"] | undefined;
  controlsBlocked: boolean;
  isMyTurn: boolean;
  isSoloMode: boolean;
  soloScheduler?: SoloSchedulerState;
  humanEliminated: boolean;
}): string {
  if (!game) {
    return "Waiting for table";
  }
  if (game.phase === "gameOver") {
    return "Game over";
  }
  if (controlsBlocked) {
    return "Resolving LIAR";
  }
  if (isSoloMode && humanEliminated) {
    return "Spectating";
  }
  if (isSoloMode && soloScheduler?.botName && !isMyTurn) {
    return `${soloScheduler.botName} is thinking`;
  }
  if (isMyTurn) {
    return game.forcedCall ? "Call bluff" : "Your move";
  }
  return "Waiting for turn";
}

function rouletteResultSentence(playerName = "Player", result: RouletteKind): string {
  return result === "LETHAL" ? `${playerName} got hit` : `${playerName} got a ${rouletteResultLabel(result)}`;
}

const SOLO_QUOTE_BANK: Record<TableQuoteTone | "rouletteDry" | "rouletteHit", string[]> = {
  thinking: ["Reading it.", "Counting tells.", "Too quiet.", "One more look."],
  play: ["Cards down.", "Your read.", "Small story.", "Buy it or don't."],
  challenge: ["LIAR.", "Show them.", "Too neat.", "I want the reveal."],
  roulette: ["Easy now.", "Hold steady.", "One pull."],
  rouletteDry: ["Dry. Lucky.", "Still seated.", "That missed."],
  rouletteHit: ["Hit. Out.", "Wet exit.", "The table takes one."],
  winner: ["Table's mine.", "I read the room.", "Last seat standing."]
};

const SOLO_PERSONALITY_QUOTES: Record<string, Partial<Record<keyof typeof SOLO_QUOTE_BANK, string[]>>> = {
  "bot-1": {
    thinking: ["Feeling lucky?", "Do I call it?", "Let’s see…"],
    play: ["Try me.", "Your call.", "Go on, call it."],
    challenge: ["I’m calling it.", "Show me.", "No way."],
    rouletteDry: ["Still here!", "Knew it.", "That’s one less."],
    rouletteHit: ["Pushed it too far.", "You got me.", "Worth a shot."],
    winner: ["Should’ve called me.", "Next round?", "Lucky me."]
  },
  "bot-2": {
    thinking: ["One second…", "Let me count.", "That’s interesting."],
    play: ["Call if you like.", "I’ll risk it.", "Over to you."],
    challenge: ["Something’s off.", "I’d like to see those.", "I don’t buy it."],
    rouletteDry: ["That was close.", "Phew.", "Still dry."],
    rouletteHit: ["Fair enough.", "Well played.", "You read me."],
    winner: ["Good game.", "Patience pays.", "Well played."]
  },
  "bot-3": {
    thinking: ["Let’s do the math.", "How many’s that now?", "Hmm…"],
    play: ["Straight face.", "Trust me. Or don’t.", "All yours."],
    challenge: ["Those odds? No.", "Nice try.", "Let’s check."],
    rouletteDry: ["Dry as a bone.", "Still in it.", "Could be worse."],
    rouletteHit: ["Pass the towel.", "Who ordered rain?", "I’ll dry off."],
    winner: ["Last one here.", "Who’s dealing next?", "I’ll take it."]
  }
};

function getSoloEventQuote(event: GameEvent, players: PublicPlayer[], localPlayerId?: string): { key: string; quote: TableQuote } | null {
  const animation = event.animation;
  if (!animation) {
    return null;
  }

  let playerId: string | undefined;
  let tone: TableQuoteTone | undefined;
  let quoteKey: keyof typeof SOLO_QUOTE_BANK | undefined;

  if (animation.kind === "play") {
    playerId = animation.playerId;
    tone = "play";
    quoteKey = "play";
  } else if (animation.kind === "challenge") {
    playerId = animation.callerId;
    tone = "challenge";
    quoteKey = "challenge";
  } else if (animation.kind === "winner") {
    playerId = animation.playerId;
    tone = "winner";
    quoteKey = "winner";
  }

  if (!playerId || !tone || !quoteKey) {
    return null;
  }

  const player = players.find((candidate) => candidate.id === playerId);
  if (!player || (player.id === localPlayerId && tone !== "winner")) {
    return null;
  }

  return {
    key: `event:${event.id}`,
    quote: {
      playerId: player.id,
      speaker: player.name,
      text: animation.kind === "play" && !player.handCount
        ? "I’m out of cards."
        : pickDeterministic(getSoloQuoteLines(player.id, quoteKey), event.id),
      tone
    }
  };
}

function getSoloResultQuote(
  challenge: NonNullable<RoomState["game"]>["lastChallenge"] | undefined,
  challengeKey: string | undefined,
  players: PublicPlayer[],
  resultConcealed: boolean,
  lastQuoteKey?: string
): { key: string; quote: TableQuote } | null {
  if (!challenge || !challengeKey || resultConcealed) {
    return null;
  }

  const key = `result:${challengeKey}`;
  if (lastQuoteKey === key) {
    return null;
  }

  const player = players.find((candidate) => candidate.id === challenge.roulettePlayerId);
  if (!player) {
    return null;
  }

  const hit = challenge.rouletteResult === "LETHAL";
  return {
    key,
    quote: {
      playerId: player.id,
      speaker: player.name,
      text: pickDeterministic(getSoloQuoteLines(player.id, hit ? "rouletteHit" : "rouletteDry"), key),
      tone: "roulette"
    }
  };
}

function getSoloQuoteLines(playerId: string, quoteKey: keyof typeof SOLO_QUOTE_BANK): string[] {
  return SOLO_PERSONALITY_QUOTES[playerId]?.[quoteKey] ?? SOLO_QUOTE_BANK[quoteKey];
}

function pickDeterministic(values: string[], seed: string): string {
  const hash = Array.from(seed).reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7);
  return values[hash % values.length] ?? values[0] ?? "";
}

function readSoundPreference(): boolean {
  try {
    return window.localStorage.getItem(SOUND_ENABLED_KEY) !== "false";
  } catch {
    return true;
  }
}

function readSavedSession(): SavedSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SavedSession) : null;
  } catch {
    return null;
  }
}

function writeSavedSession(session: SavedSession) {
  try { window.localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch {}
}

function clearSavedSession() {
  try { window.localStorage.removeItem(SESSION_KEY); } catch {}
}
