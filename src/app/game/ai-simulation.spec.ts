import { AiService } from './ai.service';
import { AiDifficulty, GameState } from './game.state.model';
import { Player } from './game.player.model';
import { GameService } from './game.service';

interface DifficultyResult {
  difficulty: AiDifficulty | 'mixed';
  games: number;
  moves: number;
  bluffs: number;
  successfulBluffs: number;
  challenges: number;
  successfulChallenges: number;
  wins: number;
  draws: number;
  bluffRate: number;
  successfulBluffRate: number;
  successfulChallengeRate: number;
  winRate: number;
  playerResults?: Record<AiDifficulty, PlayerDifficultyResult>;
}

interface PlayerDifficultyResult {
  games: number;
  moves: number;
  bluffs: number;
  successfulBluffs: number;
  challenges: number;
  successfulChallenges: number;
  wins: number;
  draws: number;
}

const SIMULATED_GAMES_PER_DIFFICULTY = 100;
const SIMULATED_MIXED_GAMES = 100;
const MAX_TURNS_PER_GAME = 10_000;

describe('AI difficulty simulation', () => {
  it('runs seeded matches and reports bluff and challenge metrics', () => {
    let simulatedNow = 1_800_000_000_000;
    const dateNow = spyOn(Date, 'now').and.callFake(() => simulatedNow);
    const random = spyOn(Math, 'random');
    const gameService = new GameService();
    const aiService = new AiService();
    const results = (['easy', 'medium', 'hard'] as const).map(difficulty =>
      simulateDifficulty(
        difficulty,
        SIMULATED_GAMES_PER_DIFFICULTY,
        gameService,
        aiService,
        random,
        value => simulatedNow = value
      )
    );

    console.log('AI-SIMULATION', JSON.stringify(results));

    expect(dateNow).toHaveBeenCalled();
    expect(results.map(result => result.difficulty)).toEqual([
      'easy',
      'medium',
      'hard',
    ]);
    for (const result of results) {
      expect(result.games).toBe(SIMULATED_GAMES_PER_DIFFICULTY);
      expect(result.moves).toBeGreaterThan(0);
      expect(result.challenges).toBeGreaterThan(0);
      expect(result.successfulChallenges).toBeLessThanOrEqual(result.challenges);
      expect(result.successfulBluffs).toBeLessThanOrEqual(result.bluffs);
      expect(result.wins + result.draws).toBe(result.games);
    }
  });

  it('runs seeded matches with one AI at each difficulty', () => {
    let simulatedNow = 1_800_000_000_000;
    spyOn(Date, 'now').and.callFake(() => simulatedNow);
    const random = spyOn(Math, 'random');
    const result = simulateDifficulty(
      'mixed',
      SIMULATED_MIXED_GAMES,
      new GameService(),
      new AiService(),
      random,
      value => simulatedNow = value
    );

    console.log('AI-MIXED-SIMULATION', JSON.stringify(result));

    expect(result.difficulty).toBe('mixed');
    expect(result.games).toBe(SIMULATED_MIXED_GAMES);
    expect(result.playerResults).toBeDefined();
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const playerResult = result.playerResults![difficulty];
      expect(playerResult.games).toBe(SIMULATED_MIXED_GAMES);
      expect(playerResult.moves).toBeGreaterThan(0);
      expect(playerResult.challenges).toBeGreaterThan(0);
      expect(playerResult.successfulBluffs)
        .toBeLessThanOrEqual(playerResult.bluffs);
      expect(playerResult.successfulChallenges)
        .toBeLessThanOrEqual(playerResult.challenges);
    }
    expect(
      Object.values(result.playerResults!).reduce(
        (total, playerResult) => total + playerResult.successfulBluffs,
        0
      )
    ).toBe(result.successfulBluffs);
  });
});

function simulateDifficulty(
  difficulty: AiDifficulty | 'mixed',
  gameCount: number,
  gameService: GameService,
  aiService: AiService,
  random: jasmine.Spy<() => number>,
  setNow: (value: number) => void
): DifficultyResult {
  const totals = {
    moves: 0,
    bluffs: 0,
    successfulBluffs: 0,
    challenges: 0,
    successfulChallenges: 0,
    wins: 0,
    draws: 0,
  };
  const playerResults: Record<AiDifficulty, PlayerDifficultyResult> = {
    easy: createPlayerDifficultyResult(),
    medium: createPlayerDifficultyResult(),
    hard: createPlayerDifficultyResult(),
  };

  for (let gameIndex = 0; gameIndex < gameCount; gameIndex++) {
    const seed = 0x51_1D_11 + gameIndex;
    random.and.callFake(createSeededRandom(seed));
    let gameNow = 1_800_000_000_000 + gameIndex * 1_000_000;
    const advanceTo = (value: number): void => {
      gameNow = Math.max(gameNow, value);
      setNow(gameNow);
    };
    setNow(gameNow);

    const players: Player[] = [0, 1, 2].map(index => ({
      id: `ai-${index}`,
      name: `AI ${index + 1}`,
      cards: [],
      isAI: true,
    }));
    const playerDifficulties = getPlayerDifficulties(difficulty);
    const playerDifficultyById = new Map(
      players.map((player, index) => [player.id, playerDifficulties[index]])
    );
    const deck = gameService.shuffleDeck(gameService.generateDeck());
    const dealerIndex = Math.floor(Math.random() * players.length);
    const firstPlayerIndex = (dealerIndex + 1) % players.length;
    const state = gameService.dealCards(players, deck, firstPlayerIndex);
    state.dealerPlayerId = players[dealerIndex].id;
    state.aiDifficulty = difficulty === 'mixed' ? 'medium' : difficulty;

    let turnCount = 0;
    while (!state.gameFinished && turnCount < MAX_TURNS_PER_GAME) {
      turnCount++;

      if (state.pendingWinnerId) {
        const automaticChallengeDeadline = state.aiFinalChallengeDeadline;
        if (automaticChallengeDeadline !== undefined) {
          advanceTo(automaticChallengeDeadline);
          if (finishByTime(
            state,
            gameService,
            gameNow,
            totals,
            playerResults,
            playerDifficultyById
          )) {
            continue;
          }
          const challenger = aiService.chooseRandomChallenger(
            state.players,
            state.pendingWinnerId
          );
          if (challenger) {
            const challengerDifficulty = playerDifficultyById.get(challenger.id)!;
            const previousSuccessfulChallenges = totals.successfulChallenges;
            const resolved = beginAndResolveChallenge(
              challenger.id,
              state,
              gameService,
              advanceTo,
              totals,
              playerResults,
              playerDifficultyById
            );
            if (resolved) {
              recordChallenge(
                playerResults[challengerDifficulty],
                totals.successfulChallenges > previousSuccessfulChallenges
              );
              continue;
            }
          }
        }

        if (state.challengeDeadline === undefined) {
          throw new Error('Final-card move is missing its challenge deadline.');
        }
        advanceTo(state.challengeDeadline);
        if (finishByTime(
          state,
          gameService,
          gameNow,
          totals,
          playerResults,
          playerDifficultyById
        )) {
          continue;
        }
        const successfulBluffCount = state.successfulBluffCount ?? 0;
        const pendingWinnerId = state.pendingWinnerId;
        gameService.finishPendingWin(state);
        recordNewSuccessfulBluff(
          state,
          successfulBluffCount,
          pendingWinnerId,
          playerResults,
          playerDifficultyById
        );
        continue;
      }

      advanceTo(gameNow + 3_000);
      if (finishByTime(
        state,
        gameService,
        gameNow,
        totals,
        playerResults,
        playerDifficultyById
      )) {
        continue;
      }

      
const currentPlayer = state.players[state.currentPlayerIndex];
const currentDifficulty = playerDifficultyById.get(currentPlayer.id)!;

let challengeResolved = false;

if (state.lastMove) {
  const lastPlayerId = state.lastMove.playerId;

  const lastPlayerIndex = state.players.findIndex(
    player => player.id === lastPlayerId
  );

  for (let offset = 1; offset < state.players.length; offset++) {
    const challengerIndex =
      (lastPlayerIndex + offset) % state.players.length;

    const challenger = state.players[challengerIndex];

    if (!challenger.isAI) {
      continue;
    }

    const challengerDifficulty =
      playerDifficultyById.get(challenger.id)!;

    if (
      aiService.shouldCallSvindli(
        challenger,
        state,
        challengerDifficulty
      )
    ) {
      const previousSuccessfulChallenges =
        totals.successfulChallenges;

      const resolved = beginAndResolveChallenge(
        challenger.id,
        state,
        gameService,
        advanceTo,
        totals,
        playerResults,
        playerDifficultyById
      );

      if (resolved) {
        recordChallenge(
          playerResults[challengerDifficulty],
          totals.successfulChallenges > previousSuccessfulChallenges
        );

        challengeResolved = true;
        break;
      }
    }
  }
}

if (challengeResolved) {
  continue;
}


      state.aiDifficulty = currentDifficulty;
      const card = aiService.chooseCard(
        currentPlayer,
        state.nextCardValue,
        state
      );
      if (!card) {
        throw new Error(`Player ${currentPlayer.id} has no card to play.`);
      }
      const currentPlayerResults = playerResults[currentDifficulty];
      currentPlayerResults.moves++;
      if (card.value !== state.nextCardValue) {
        totals.bluffs++;
        currentPlayerResults.bluffs++;
      }
      const previousMovePlayerId = state.lastMove?.playerId;
      const successfulBluffCount = state.successfulBluffCount ?? 0;
      if (!gameService.playMove(
        currentPlayer.id,
        [card],
        state.nextCardValue,
        state
      )) {
        throw new Error(`AI move rejected for player ${currentPlayer.id}.`);
      }
      recordNewSuccessfulBluff(
        state,
        successfulBluffCount,
        previousMovePlayerId,
        playerResults,
        playerDifficultyById
      );
      totals.moves++;
    }

    if (!state.gameFinished) {
      throw new Error(
        `${difficulty} game ${gameIndex + 1} exceeded ${MAX_TURNS_PER_GAME} turns.`
      );
    }

    totals.successfulBluffs += state.successfulBluffCount ?? 0;
    if (state.winnerIds?.length === 1) {
      totals.wins++;
    } else {
      totals.draws++;
    }
    for (let index = 0; index < players.length; index++) {
      const playerDifficulty = playerDifficulties[index];
      const playerResult = playerResults[playerDifficulty];
      playerResult.games++;
      if (state.winnerIds?.length === 1) {
        if (state.winnerIds[0] === players[index].id) {
          playerResult.wins++;
        }
      } else if (state.isDraw) {
        playerResult.draws++;
      }
    }
  }

  return {
    difficulty,
    games: gameCount,
    ...totals,
    bluffRate: rate(totals.bluffs, totals.moves),
    successfulBluffRate: rate(totals.successfulBluffs, totals.bluffs),
    successfulChallengeRate: rate(
      totals.successfulChallenges,
      totals.challenges
    ),
    winRate: rate(totals.wins, gameCount),
    ...(difficulty === 'mixed' ? { playerResults } : {}),
  };
}

function getPlayerDifficulties(
  difficulty: AiDifficulty | 'mixed'
): AiDifficulty[] {
  return difficulty === 'mixed'
    ? ['easy', 'medium', 'hard']
    : [difficulty, difficulty, difficulty];
}

function createPlayerDifficultyResult(): PlayerDifficultyResult {
  return {
    games: 0,
    moves: 0,
    bluffs: 0,
    successfulBluffs: 0,
    challenges: 0,
    successfulChallenges: 0,
    wins: 0,
    draws: 0,
  };
}

function recordChallenge(
  playerResult: PlayerDifficultyResult,
  successful: boolean
): void {
  playerResult.challenges++;
  if (successful) {
    playerResult.successfulChallenges++;
  }
}

function beginAndResolveChallenge(
  challengerId: string,
  state: GameState,
  gameService: GameService,
  advanceTo: (value: number) => void,
  totals: Pick<DifficultyResult, 'challenges' | 'successfulChallenges'>,
  playerResults: Record<AiDifficulty, PlayerDifficultyResult>,
  playerDifficultyById: Map<string, AiDifficulty>
): boolean {
  const wasBluff = gameService.callSvindli(challengerId, state);
  if (state.revealDeadline === undefined) {
    return false;
  }

  totals.challenges++;
  if (wasBluff) {
    totals.successfulChallenges++;
  }
  const revealStartedAt = Date.now();
  advanceTo(state.revealDeadline);
  const revealDuration = Date.now() - revealStartedAt;
  if (!gameService.finishSvindliChallenge(state)) {
    throw new Error('AI challenge could not be resolved.');
  }
  if (!state.gameFinished && state.gameDeadline !== undefined) {
    state.gameDeadline += revealDuration;
    advanceTo(Date.now() + 5_000);
    const successfulBluffCount = state.successfulBluffCount ?? 0;
    const lastMovePlayerId = state.lastMove?.playerId;
    gameService.finishByTime(state);
    if (
      (state.successfulBluffCount ?? 0) > successfulBluffCount &&
      lastMovePlayerId
    ) {
      const difficulty = playerDifficultyById.get(lastMovePlayerId);
      if (difficulty) {
        playerResults[difficulty].successfulBluffs++;
      }
    }
  }
  return true;
}

function finishByTime(
  state: GameState,
  gameService: GameService,
  now: number,
  totals: Pick<DifficultyResult, 'successfulBluffs'>,
  playerResults: Record<AiDifficulty, PlayerDifficultyResult>,
  playerDifficultyById: Map<string, AiDifficulty>
): boolean {
  const successfulBluffCount = state.successfulBluffCount ?? 0;
  const lastMovePlayerId = state.lastMove?.playerId;
  const pendingUnchallengedBluff =
    state.pendingWinnerId !== undefined &&
    state.pendingChallengerId === undefined &&
    state.lastMove?.cards.some(card => card.value !== state.lastMove?.declaredValue);
  const finished = gameService.finishByTime(state, now);
  if (finished && pendingUnchallengedBluff) {
    totals.successfulBluffs++;
    const difficulty = playerDifficultyById.get(state.lastMove!.playerId);
    if (difficulty) {
      playerResults[difficulty].successfulBluffs++;
    }
  }
  if ((state.successfulBluffCount ?? 0) > successfulBluffCount && lastMovePlayerId) {
    const difficulty = playerDifficultyById.get(lastMovePlayerId);
    if (difficulty) {
      playerResults[difficulty].successfulBluffs++;
    }
  }
  return finished;
}

function recordNewSuccessfulBluff(
  state: GameState,
  previousCount: number,
  playerId: string | undefined,
  playerResults: Record<AiDifficulty, PlayerDifficultyResult> | undefined,
  playerDifficultyById: Map<string, AiDifficulty> | undefined
): void {
  if (
    (state.successfulBluffCount ?? 0) <= previousCount ||
    !playerId ||
    !playerResults ||
    !playerDifficultyById
  ) {
    return;
  }

  const difficulty = playerDifficultyById.get(playerId);
  if (difficulty) {
    playerResults[difficulty].successfulBluffs++;
  }
}

function rate(numerator: number, denominator: number): number {
  return denominator === 0
    ? 0
    : Number(((numerator / denominator) * 100).toFixed(2));
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}
