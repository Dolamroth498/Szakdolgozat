import { Card } from './card.model';
import { GameState } from './game.state.model';
import { Player } from './game.player.model';
import { GameService } from './game.service';

describe('GameService', () => {
  let service: GameService;

  beforeEach(() => {
    service = new GameService();
  });

  function createPlayer(id: string, cards: Card[] = []): Player {
    return { id, name: `Player ${id}`, cards, isAI: false };
  }

  function createState(firstPlayerCards: Card[] = []): GameState {
    return {
      players: [
        createPlayer('1', firstPlayerCards),
        createPlayer('2'),
        createPlayer('3'),
      ],
      discardPile: [],
      currentPlayerIndex: 0,
      nextCardValue: 'VII',
      successfulBluffCount: 0,
      successfulSvindliCount: 0,
      moveCount: 1,
      gameFinished: false,
    };
  }

  it('creates a 32-card deck with unique suit and value combinations', () => {
    const deck = service.generateDeck();

    expect(deck.length).toBe(32);
    expect(new Set(deck.map(card => `${card.value}-${card.suit}`)).size).toBe(32);
  });

  it('shuffles without changing the source deck or losing cards', () => {
    const deck = service.generateDeck();
    const shuffled = service.shuffleDeck(deck);

    expect(shuffled).not.toBe(deck);
    expect(deck.length).toBe(32);
    expect(shuffled.map(card => `${card.value}-${card.suit}`).sort()).toEqual(
      deck.map(card => `${card.value}-${card.suit}`).sort()
    );
  });

  it('deals every card as evenly as possible without mutating its inputs', () => {
    const deck = service.generateDeck();
    const players = [
      createPlayer('1'),
      createPlayer('2'),
      createPlayer('3'),
    ];
    const state = service.dealCards(players, deck);

    expect(state.players.map(player => player.cards.length)).toEqual([11, 11, 10]);
    expect(state.players.flatMap(player => player.cards).length).toBe(32);
    expect(deck.length).toBe(32);
    expect(players.every(player => player.cards.length === 0)).toBeTrue();
    expect(state.gameDeadline).toBe(state.startedAt! + 15 * 60 * 1000);
    expect(state.gameId).toBeTruthy();
    expect(state.roundsStarted).toBe(1);
  });

  it('starts dealing with the player after the dealer', () => {
    const deck = service.generateDeck();
    const players = [
      createPlayer('1'),
      createPlayer('2'),
      createPlayer('3'),
    ];

    const state = service.dealCards(players, deck, 1);

    expect(state.currentPlayerIndex).toBe(1);
    expect(state.players.map(player => player.cards.length)).toEqual([10, 11, 11]);
    expect(state.players[1].cards[0]).toEqual(deck[0]);
    expect(state.players[2].cards[0]).toEqual(deck[1]);
    expect(state.players[0].cards[0]).toEqual(deck[2]);
    expect(
      state.players.flatMap(player => player.cards)
        .map(card => `${card.suit}-${card.value}`)
        .sort()
    ).toEqual(
      deck.map(card => `${card.suit}-${card.value}`).sort()
    );
  });

  it('deals four-player games evenly regardless of which player receives first', () => {
    const deck = service.generateDeck();
    const players = [
      createPlayer('1'),
      createPlayer('2'),
      createPlayer('3'),
      createPlayer('4'),
    ];

    const state = service.dealCards(players, deck, 3);

    expect(state.currentPlayerIndex).toBe(3);
    expect(state.players.map(player => player.cards.length)).toEqual([8, 8, 8, 8]);
    expect(state.players[3].cards[0]).toEqual(deck[0]);
  });

  it('rejects an invalid first recipient index', () => {
    expect(() => service.dealCards(
      [createPlayer('1'), createPlayer('2')],
      service.generateDeck(),
      2
    )).toThrowError(RangeError);
  });

  it('rejects dealing when there are no players', () => {
    expect(() => service.dealCards([], service.generateDeck())).toThrowError(
      RangeError
    );
  });

  it('counts a new round when the sequence advances from ace to seven', () => {
    const state = createState([
      { suit: 'piros', value: 'VII' },
      { suit: 'zöld', value: 'VIII' },
    ]);
    state.nextCardValue = 'ász';
    state.roundsStarted = 1;

    expect(
      service.playMove('1', [state.players[0].cards[0]], 'ász', state)
    ).toBeTrue();

    expect(state.nextCardValue).toBe('VII');
    expect(state.roundsStarted).toBe(2);
  });

  it('counts a bluff as successful when the next valid move passes its challenge', () => {
    const bluffCard: Card = { suit: 'piros', value: 'VIII' };
    const nextCard: Card = { suit: 'makk', value: 'VIII' };
    const state = createState([bluffCard, { suit: 'zöld', value: 'IX' }]);
    state.players[1].cards.push(nextCard);

    expect(service.playMove('1', [bluffCard], 'VII', state)).toBeTrue();
    expect(state.successfulBluffCount).toBe(0);

    expect(service.playMove('2', [nextCard], 'VIII', state)).toBeTrue();
    expect(state.successfulBluffCount).toBe(1);
  });

  it('rejects a move from a player whose turn it is not', () => {
    const card: Card = { suit: 'piros', value: 'VII' };
    const state = createState([card]);

    expect(service.playMove('2', [card], 'VII', state)).toBeFalse();
    expect(state.players[0].cards).toEqual([card]);
    expect(state.discardPile).toEqual([]);
  });

  it('rejects moves and timeout completion while the game is paused', () => {
    const card: Card = { suit: 'piros', value: 'VII' };
    const state = createState([card]);
    state.gamePaused = true;
    state.pausedAt = Date.now();
    state.gameDeadline = 0;

    expect(service.playMove('1', [card], 'VII', state)).toBeFalse();
    expect(service.finishByTime(state, Date.now())).toBeFalse();
    expect(state.players[0].cards).toEqual([card]);
    expect(state.discardPile).toEqual([]);
    expect(state.gameFinished).toBeFalse();
  });

  it('ends a paused game as a loss when a player forfeits', () => {
    const state = createState();
    state.players[0].id = 'human';
    state.players[0].isAI = false;
    state.players[0].cards = [
      { suit: 'piros', value: 'VII' },
    ];
    state.players[1].id = 'ai-1';
    state.players[1].isAI = true;
    state.players[1].cards = [
      { suit: 'zöld', value: 'VII' },
      { suit: 'makk', value: 'VIII' },
    ];
    state.players[2].id = 'ai-2';
    state.players[2].isAI = true;
    state.players[2].cards = [
      { suit: 'tök', value: 'VII' },
      { suit: 'piros', value: 'VIII' },
      { suit: 'zöld', value: 'IX' },
    ];
    state.gamePaused = true;
    state.pausedAt = Date.now();
    state.localTurnLockedAt = Date.now();
    state.pendingWinnerId = 'ai-1';
    state.challengeDeadline = Date.now() + 10_000;
    state.aiFinalChallengeDeadline = Date.now() + 5_000;

    expect(service.forfeitGame('human', state)).toBeTrue();
    expect(state.gameFinished).toBeTrue();
    expect(state.forfeitedPlayerId).toBe('human');
    expect(state.winnerIds).toEqual(['ai-1']);
    expect(state.winnerId).toBe('ai-1');
    expect(state.isDraw).toBeFalse();
    expect(state.gamePaused).toBeFalse();
    expect(state.pausedAt).toBeUndefined();
    expect(state.pendingWinnerId).toBeUndefined();
    expect(state.challengeDeadline).toBeUndefined();
    expect(state.aiFinalChallengeDeadline).toBeUndefined();
  });

  it('awards a forfeiter tie to the only remaining player in that place', () => {
    const state = createState();
    state.players[0].id = 'forfeiter';
    state.players[0].cards = [{ suit: 'piros', value: 'VII' }];
    state.players[1].id = 'tied-player';
    state.players[1].cards = [{ suit: 'zöld', value: 'VII' }];
    state.players[2].id = 'next-player';
    state.players[2].cards = [
      { suit: 'makk', value: 'VII' },
      { suit: 'tök', value: 'VIII' },
    ];
    state.gamePaused = true;

    expect(service.forfeitGame('forfeiter', state)).toBeTrue();
    expect(state.winnerIds).toEqual(['tied-player']);
    expect(state.winnerId).toBe('tied-player');
    expect(state.isDraw).toBeFalse();
  });

  it('keeps a timeout-style draw when multiple remaining players share the fewest cards', () => {
    const state = createState();
    state.players[0].id = 'forfeiter';
    state.players[0].cards = [{ suit: 'piros', value: 'VII' }];
    state.players[1].id = 'tied-player-1';
    state.players[1].cards = [{ suit: 'zöld', value: 'VII' }];
    state.players[2].id = 'tied-player-2';
    state.players[2].cards = [{ suit: 'makk', value: 'VII' }];
    state.gamePaused = true;

    expect(service.forfeitGame('forfeiter', state)).toBeTrue();
    expect(state.winnerIds).toEqual(['tied-player-1', 'tied-player-2']);
    expect(state.winnerId).toBeUndefined();
    expect(state.isDraw).toBeTrue();
  });

  it('does not allow forfeiting an active or completed game', () => {
    const state = createState();

    expect(service.forfeitGame('1', state)).toBeFalse();
    state.gamePaused = true;
    state.gameFinished = true;
    expect(service.forfeitGame('1', state)).toBeFalse();
  });

  it('rejects duplicate or invalid cards without changing the game state', () => {
    const card: Card = { suit: 'piros', value: 'VII' };
    const secondCard: Card = { suit: 'zöld', value: 'VIII' };
    const state = createState([card, secondCard]);

    expect(service.playMove('1', [card, card], 'VII', state)).toBeFalse();
    expect(service.playMove('1', [card, secondCard], 'VII', state)).toBeFalse();
    expect(service.playMove('1', [{ suit: 'zöld', value: 'VII' }], 'VII', state))
      .toBeFalse();
    expect(state.players[0].cards).toEqual([card, secondCard]);
    expect(state.discardPile).toEqual([]);
  });

  it('advances the turn and declared value after a valid move', () => {
    const playedCard: Card = { suit: 'piros', value: 'VII' };
    const heldCard: Card = { suit: 'zöld', value: 'VIII' };
    const state = createState([playedCard, heldCard]);

    expect(service.playMove('1', [playedCard], 'VII', state)).toBeTrue();
    expect(state.players[0].cards).toEqual([heldCard]);
    expect(state.discardPile).toEqual([playedCard]);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.nextCardValue).toBe('VIII');
    expect(state.lastMove?.count).toBe(1);
  });

  it('remembers the actual value of AI cards still in the discard pile', () => {
    const aiCard: Card = { suit: 'makk', value: 'VIII' };
    const ai = { ...createPlayer('1', [aiCard]), isAI: true };
    const state = createState([aiCard]);
    state.players[0] = ai;

    expect(service.playMove('1', [aiCard], 'VII', state)).toBeTrue();
    expect(state.aiKnownDiscards).toEqual([
      { playerId: '1', cards: [aiCard] },
    ]);
    expect(state.lastMove?.declaredValue).toBe('VII');
    expect(state.aiKnownDiscards?.[0].cards[0].value).toBe('VIII');
  });

  it('updates AI beliefs when a challenge reveals and transfers the discard pile', () => {
    const playedCard: Card = { suit: 'piros', value: 'VII' };
    const state = createState([
      playedCard,
      { suit: 'zöld', value: 'VIII' },
    ]);
    state.players[1].isAI = true;
    state.players[1].cards = [{ suit: 'makk', value: 'IX' }];

    expect(service.playMove('1', [playedCard], 'VII', state)).toBeTrue();
    const belief = state.aiBeliefs?.find(item => item.playerId === '2');
    expect(belief?.lastMoveCardProbabilities.length).toBe(32);

    expect(service.callSvindli('2', state)).toBeFalse();
    expect(
      belief?.lastMoveCardProbabilities.find(
        move => move.card.suit === playedCard.suit &&
          move.card.value === playedCard.value
      )?.probability
    ).toBe(1);

    state.revealDeadline = Date.now() - 1;
    expect(service.finishSvindliChallenge(state)).toBeTrue();
    expect(
      belief?.cards.find(
        card =>
          card.card.suit === playedCard.suit &&
          card.card.value === playedCard.value
      )?.locations.find(location => location.playerId === '2')?.probability
    ).toBe(1);
    expect(belief?.cards.every(card => card.discardProbability === 0)).toBeTrue();
  });

  it('ends the game when a player plays their last card', () => {
    const lastCard: Card = { suit: 'piros', value: 'VII' };
    const state = createState([lastCard]);
    const now = Date.now();

    expect(service.playMove('1', [lastCard], 'VII', state)).toBeTrue();
    expect(state.gameFinished).toBeFalse();
    expect(state.pendingWinnerId).toBe('1');
    expect(state.challengeDeadline).toBeGreaterThanOrEqual(now + 4_999);
    expect(state.challengeDeadline).toBeLessThanOrEqual(now + 5_000);
    expect(state.aiFinalChallengeDeadline).toBeGreaterThanOrEqual(now + 2_999);
    expect(state.aiFinalChallengeDeadline).toBeLessThanOrEqual(
      Date.now() + 3_000
    );
  });

  it('does not allow a challenge on the first card of a game', () => {
    const firstCard: Card = { suit: 'piros', value: 'VII' };
    const state = createState([firstCard]);
    state.moveCount = 0;

    expect(service.playMove('1', [firstCard], 'VII', state)).toBeTrue();
    expect(service.callSvindli('2', state)).toBeFalse();
    expect(state.discardPile).toEqual([firstCard]);
  });

  it('declares a pending winner after the final-card challenge window expires', () => {
    const lastCard: Card = { suit: 'piros', value: 'VII' };
    const state = createState([lastCard]);

    service.playMove('1', [lastCard], 'VII', state);
    expect(service.finishPendingWin(state)).toBeFalse();
    expect(state.gameFinished).toBeFalse();

    state.challengeDeadline = Date.now() - 1;

    expect(service.finishPendingWin(state)).toBeTrue();
    expect(state.gameFinished).toBeTrue();
    expect(state.winnerId).toBe('1');
    expect(state.pendingWinnerId).toBeUndefined();
    expect(state.aiFinalChallengeDeadline).toBeUndefined();
  });

  it('ends a timed game with the player who has the fewest cards', () => {
    const state = createState();
    state.gameDeadline = 10_000;
    state.players[0].cards = [
      { suit: 'piros', value: 'VII' },
      { suit: 'zöld', value: 'VIII' },
    ];
    state.players[1].cards = [{ suit: 'makk', value: 'IX' }];
    state.players[2].cards = [
      { suit: 'tök', value: 'X' },
      { suit: 'piros', value: 'ász' },
    ];

    expect(service.finishByTime(state, 9_999)).toBeFalse();
    expect(service.finishByTime(state, 10_000)).toBeTrue();
    expect(state.gameFinished).toBeTrue();
    expect(state.winnerIds).toEqual(['2']);
    expect(state.winnerId).toBe('2');
    expect(state.isDraw).toBeFalse();
  });

  it('declares a draw when multiple players share the fewest cards at time limit', () => {
    const state = createState();
    state.gameDeadline = 10_000;
    state.players[0].cards = [{ suit: 'piros', value: 'VII' }];
    state.players[1].cards = [{ suit: 'makk', value: 'IX' }];
    state.players[2].cards = [
      { suit: 'tök', value: 'X' },
      { suit: 'piros', value: 'ász' },
    ];
    state.pendingWinnerId = '1';
    state.challengeDeadline = 12_000;
    state.aiFinalChallengeDeadline = 11_000;

    expect(service.finishByTime(state, 10_000)).toBeTrue();
    expect(state.gameFinished).toBeTrue();
    expect(state.winnerIds).toEqual(['1', '2']);
    expect(state.winnerId).toBeUndefined();
    expect(state.isDraw).toBeTrue();
    expect(state.pendingWinnerId).toBeUndefined();
    expect(state.challengeDeadline).toBeUndefined();
    expect(state.aiFinalChallengeDeadline).toBeUndefined();
  });

  it('keeps the game running when the final card is successfully challenged', () => {
    const lastBluffCard: Card = { suit: 'piros', value: 'ász' };
    const state = createState([lastBluffCard]);
    state.aiKnownDiscards = [{
      playerId: '1',
      cards: [{ suit: 'makk', value: 'VIII' }],
    }];

    service.playMove('1', [lastBluffCard], 'VII', state);

    expect(service.callSvindli('2', state)).toBeTrue();
    state.revealDeadline = Date.now() - 1;
    expect(service.finishSvindliChallenge(state)).toBeTrue();
    expect(state.gameFinished).toBeFalse();
    expect(state.pendingWinnerId).toBeUndefined();
    expect(state.players[0].cards).toContain(lastBluffCard);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.aiKnownDiscards).toEqual([]);
    expect(state.aiFinalChallengeDeadline).toBeUndefined();
  });

  it('declares the pending winner when the final-card challenge is incorrect', () => {
    const lastCard: Card = { suit: 'piros', value: 'VII' };
    const state = createState([lastCard]);

    service.playMove('1', [lastCard], 'VII', state);

    expect(service.callSvindli('2', state)).toBeFalse();
    expect(state.gameFinished).toBeFalse();
    state.revealDeadline = Date.now() - 1;
    expect(service.finishSvindliChallenge(state)).toBeTrue();
    expect(state.gameFinished).toBeTrue();
    expect(state.winnerId).toBe('1');
    expect(state.successfulSvindliCount).toBe(0);
    expect(state.pendingWinnerId).toBeUndefined();
    expect(state.challengeDeadline).toBeUndefined();
    expect(state.aiFinalChallengeDeadline).toBeUndefined();
    expect(state.revealDeadline).toBeUndefined();
    expect(state.players[1].cards).toContain(lastCard);
    expect(service.finishPendingWin(state)).toBeFalse();
  });

  it('allows only players other than the player who made the last move to challenge', () => {
    const card: Card = { suit: 'piros', value: 'VII' };
    const state = createState([card, { suit: 'zöld', value: 'VIII' }]);

    expect(service.callSvindli('2', state)).toBeFalse();
    expect(service.playMove('1', [card], 'VII', state)).toBeTrue();
    expect(service.callSvindli('1', state)).toBeFalse();
    expect(service.callSvindli('unknown', state)).toBeFalse();
    expect(state.discardPile).toEqual([card]);
  });

  it('gives the pile to the bluffer and continues after them after a correct challenge', () => {
    const bluffCard: Card = { suit: 'piros', value: 'ász' };
    const nextPlayerCard: Card = { suit: 'zöld', value: 'VII' };
    const state = createState([bluffCard, { suit: 'zöld', value: 'VIII' }]);
    state.players[1].cards.push(nextPlayerCard, { suit: 'makk', value: 'X' });

    service.playMove('1', [bluffCard], 'VII', state);

    expect(service.callSvindli('3', state)).toBeTrue();
    expect(state.players[0].cards).not.toContain(bluffCard);
    expect(state.discardPile).toContain(bluffCard);
    expect(state.revealDeadline).toBeGreaterThan(Date.now());
    expect(service.finishSvindliChallenge(state)).toBeFalse();
    expect(
      service.playMove('2', [nextPlayerCard], state.nextCardValue, state)
    ).toBeFalse();

    state.revealDeadline = Date.now() - 1;
    expect(service.finishSvindliChallenge(state)).toBeTrue();
    expect(state.players[0].cards).toContain(bluffCard);
    expect(state.discardPile).toEqual([]);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.nextCardValue).toBe('VII');
    expect(state.lastMove).toBeUndefined();
    expect(state.successfulSvindliCount).toBe(1);
    expect(state.successfulBluffCount).toBe(0);

    expect(service.playMove('2', [nextPlayerCard], state.nextCardValue, state))
      .toBeTrue();
    expect(state.lastMove?.declaredValue).toBe('VII');
    expect(state.nextCardValue).toBe('VIII');
  });

  it('counts an unchallenged final bluff when its challenge period expires', () => {
    const bluffCard: Card = { suit: 'piros', value: 'ász' };
    const state = createState([bluffCard]);

    expect(service.playMove('1', [bluffCard], 'VII', state)).toBeTrue();
    state.challengeDeadline = Date.now() - 1;

    expect(service.finishPendingWin(state)).toBeTrue();
    expect(state.successfulBluffCount).toBe(1);
  });

  it('gives the pile to a mistaken accuser and advances to the following value', () => {
    const truthfulCard: Card = { suit: 'piros', value: 'VII' };
    const state = createState([
      truthfulCard,
      { suit: 'zöld', value: 'VIII' },
    ]);

    service.playMove('1', [truthfulCard], 'VII', state);

    expect(service.callSvindli('3', state)).toBeFalse();
    expect(state.players[2].cards).not.toContain(truthfulCard);
    expect(state.discardPile).toContain(truthfulCard);

    state.revealDeadline = Date.now() - 1;
    expect(service.finishSvindliChallenge(state)).toBeTrue();
    expect(state.players[2].cards).toContain(truthfulCard);
    expect(state.discardPile).toEqual([]);
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.nextCardValue).toBe('VIII');
    expect(state.lastMove).toBeUndefined();
  });
});
