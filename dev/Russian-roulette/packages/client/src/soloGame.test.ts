import { describe, expect, it } from "vitest";
import { callLiar, isLiarCard, playCards, startGame, toPublicGameState, type GameEvent } from "@rrld/shared";
import {
  BOT_PERSONALITIES,
  chooseBotAction,
  createSoloPlayers,
  createSoloRoom,
  getSoloBotDelayMs,
  getSoloTurnPhase,
  runBotTurn,
  SOLO_BOT_IDS,
  SOLO_HUMAN_ID
} from "./soloGame";

describe("solo bot demo helpers", () => {
  it("starts one human with three named bot opponents", () => {
    const players = createSoloPlayers("Player");

    expect(players).toEqual([
      { id: SOLO_HUMAN_ID, name: "Player" },
      { id: "bot-1", name: "Rook" },
      { id: "bot-2", name: "Vale" },
      { id: "bot-3", name: "Flint" }
    ]);
  });

  it("creates a public solo room without exposing bot hands", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"));
    const room = createSoloRoom(state, 3);

    expect(room.code).toBe("SOLO-3");
    expect(room.hostId).toBe(SOLO_HUMAN_ID);
    expect(room.you?.playerId).toBe(SOLO_HUMAN_ID);
    expect(room.game?.phase).toBe("playing");
    expect(room.players).toHaveLength(4);
    expect(room.players.every((player) => typeof player.handCount === "number")).toBe(true);
    expect(JSON.stringify(room)).not.toContain("KING-");
    expect(JSON.stringify(room)).not.toContain("QUEEN-");
    expect(JSON.stringify(room)).not.toContain("ACE-");
  });

  it("forces bots to call LIAR when the engine says a challenge is required", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"));
    const humanCards = state.players.find((player) => player.id === SOLO_HUMAN_ID)!.hand.slice(0, 1).map((card) => card.id);
    const afterHumanPlay = playCards(state, SOLO_HUMAN_ID, humanCards).state;
    afterHumanPlay.players
      .filter((player) => player.id !== SOLO_BOT_IDS[0])
      .forEach((player) => {
        player.hand = [];
      });

    expect(afterHumanPlay.currentTurnPlayerId).toBe(SOLO_BOT_IDS[0]);
    expect(chooseBotAction(afterHumanPlay, SOLO_BOT_IDS[0], () => 0.99)).toEqual({ type: "call" });
  });

  it("lets bots play cards locally without a socket server", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"));
    const firstHumanCard = state.players.find((player) => player.id === SOLO_HUMAN_ID)!.hand[0]!.id;
    const afterHumanPlay = playCards(state, SOLO_HUMAN_ID, [firstHumanCard]).state;
    const result = runBotTurn(afterHumanPlay, afterHumanPlay.currentTurnPlayerId!, () => 0.99);

    expect(result.state.turnNumber).toBeGreaterThan(afterHumanPlay.turnNumber);
    expect(result.events.some((event) => event.kind === "play")).toBe(true);
  });

  it("uses distinct bot personalities when choosing challenges", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"), { rng: () => 0.37 });
    const firstHumanCard = state.players.find((player) => player.id === SOLO_HUMAN_ID)!.hand[0]!.id;
    const afterHumanPlay = playCards(state, SOLO_HUMAN_ID, [firstHumanCard]).state;

    expect(BOT_PERSONALITIES["bot-1"].style).toBe("aggressive");
    expect(BOT_PERSONALITIES["bot-2"].style).toBe("cautious");
    expect(chooseBotAction(afterHumanPlay, "bot-1", () => 0.3)).toEqual({ type: "call" });
    expect(chooseBotAction(afterHumanPlay, "bot-2", () => 0.3).type).toBe("play");
  });

  it("slows bot turns when the human is only spectating", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"));
    const normalDelay = getSoloBotDelayMs(state, () => 0, 1_000);
    state.players.find((player) => player.id === SOLO_HUMAN_ID)!.eliminated = true;

    expect(getSoloBotDelayMs(state, () => 0, 1_000)).toBeGreaterThan(normalDelay);
  });

  it("never lets solo bots move before a roulette lock expires", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"));
    state.actionsLockedUntil = 8_000;

    expect(getSoloBotDelayMs(state, () => 0, 1_000)).toBeGreaterThanOrEqual(7_120);
  });

  it("reports solo scheduler phases for human, bot, challenge, spectator, and game over states", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"));

    expect(getSoloTurnPhase(state, false, true, 1_000)).toBe("humanTurn");
    expect(getSoloTurnPhase(state, true, true, 1_000)).toBe("resolvingChallenge");

    const firstHumanCard = state.players.find((player) => player.id === SOLO_HUMAN_ID)!.hand[0]!.id;
    const botTurn = playCards(state, SOLO_HUMAN_ID, [firstHumanCard]).state;
    expect(getSoloTurnPhase(botTurn, false, true, 1_000)).toBe("botThinking");

    botTurn.players.find((player) => player.id === SOLO_HUMAN_ID)!.eliminated = true;
    expect(getSoloTurnPhase(botTurn, false, true, 1_000)).toBe("spectating");

    botTurn.phase = "gameOver";
    expect(getSoloTurnPhase(botTurn, false, true, 1_000)).toBe("gameOver");
  });

  it("shortens bot delays only when fast forward is enabled", () => {
    const { state } = startGame(createSoloPlayers("Solo Player"));
    state.players.find((player) => player.id === SOLO_HUMAN_ID)!.eliminated = true;

    const normalDelay = getSoloBotDelayMs(state, () => 0, 1_000);
    const fastDelay = getSoloBotDelayMs(state, () => 0, 1_000, true);

    expect(fastDelay).toBeLessThan(normalDelay);
    expect(fastDelay).toBeGreaterThanOrEqual(420);
  });
});

describe("solo decision making", () => {
  function afterOpening(size = 1) {
    const { state } = startGame(createSoloPlayers(), { rng: () => 0.37 });
    return playCards(state, SOLO_HUMAN_ID, state.players[0].hand.slice(0, size).map((card) => card.id)).state;
  }

  it("uses only the bot's own cards and public counts, never hidden cards or chamber order", () => {
    const state = afterOpening();
    const countsOnly = <T>(items: T[]) => new Proxy(items, {
      get(target, key) {
        if (key === "length") return target.length;
        throw new Error("Looked at hidden information");
      }
    });
    for (const actor of state.players) {
      if (actor.id !== "bot-1") actor.hand = countsOnly(actor.hand);
      actor.revolver = countsOnly(actor.revolver);
    }
    state.previousPlay!.cards = countsOnly(state.previousPlay!.cards);
    for (const play of state.pile) play.cards = countsOnly(play.cards);
    expect(chooseBotAction(state, "bot-1", () => 0.99).type).toBe("play");
    expect(chooseBotAction(state, "bot-1", () => 0.01).type).toBe("call");
  });

  it("treats a large claim as less credible and weighs the risk of a final chamber", () => {
    const roll = () => 0.5;
    expect(chooseBotAction(afterOpening(1), "bot-1", roll).type).toBe("play");
    const two = afterOpening(2);
    expect(chooseBotAction(two, "bot-1", roll).type).toBe("call");
    two.players[1].revolver.length = 1;
    expect(chooseBotAction(two, "bot-1", roll).type).toBe("play");
  });

  it("can draw a forced challenge with three safe cards including Jokers", () => {
    const state = afterOpening();
    const bot = state.players[1];
    state.players[2].hand = [];
    state.players[3].hand = [];
    bot.hand = [bot.hand[1], bot.hand[3], { rank: "JOKER", id: "JOKER-2" }];
    expect(chooseBotAction(state, bot.id, () => 0)).toEqual({ type: "play", cardIds: bot.hand.map((card) => card.id) });
    expect(toPublicGameState(runBotTurn(state, bot.id, () => 0).state).forcedCall).toBe(true);
  });

  it("challenges instead of knowingly losing the final heads-up bluff", () => {
    const state = afterOpening();
    state.players[2].hand = [];
    state.players[3].hand = [];
    const bot = state.players[1];
    bot.hand = [{ rank: "ACE", id: "ACE-5" }];
    expect(chooseBotAction(state, bot.id, () => 0.999)).toEqual({ type: "call" });
  });

  it("remembers a public reveal against this opponent without blaming unrelated players", () => {
    const state = afterOpening();
    const reveal = (accusedId: string, lied: boolean): GameEvent => ({
      id: "earlier-challenge", kind: "challenge", message: "", createdAt: 0,
      animation: { kind: "challenge", accusedId, callerId: "bot-3", revealedCards: [], liarCardIds: lied ? ["ACE-1"] : [] }
    });
    const read = (event: GameEvent) => chooseBotAction(state, "bot-1", () => 0.4, [event]).type;
    expect(read(reveal(SOLO_HUMAN_ID, true))).toBe("call");
    expect(read(reveal(SOLO_HUMAN_ID, false))).toBe("play");
    expect(read(reveal("bot-2", true))).toBe("play");
  });

  it("does not keep delaying every later turn for a challenge which has finished", () => {
    const state = afterOpening();
    const ordinary = getSoloBotDelayMs(state, () => 0.5);
    const previous = callLiar(state, "bot-1").state;
    state.lastChallenge = previous.lastChallenge;
    expect(getSoloBotDelayMs(state, () => 0.5)).toBe(ordinary);
  });

  it("finishes seeded games with legal varied plays, including three-card bluffs", () => {
    const lengths = new Set<number>();
    let bluffs = 0;
    for (let seed = 1; seed <= 40; seed++) {
      let value = seed;
      const rng = () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296);
      let { state } = startGame(createSoloPlayers(), { rng });
      for (let i = 0; i < 500 && state.phase === "playing"; i++) {
        const actor = state.currentTurnPlayerId!;
        const result = runBotTurn(state, actor, rng);
        const play = result.state.previousPlay;
        if (play && actor !== SOLO_HUMAN_ID) {
          lengths.add(play.cards.length);
          if (play.cards.length === 3 && play.cards.some((card) => isLiarCard(card, state.tableRank))) bluffs++;
        }
        state = result.state;
      }
      expect(state.phase).toBe("gameOver");
      expect(state.players.filter((p) => !p.eliminated).map((p) => p.id)).toEqual([state.winnerId]);
    }
    expect([...lengths].sort()).toEqual([1, 2, 3]);
    expect(bluffs).toBeGreaterThan(0);
  });
});
