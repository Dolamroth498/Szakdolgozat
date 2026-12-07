import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { GameState } from './game.state.model';

@Injectable({
  providedIn: 'root',
})
export class GameStateStorageService {
  private readonly storageKey = 'svindli-current-game-v1';
  private readonly isBrowser: boolean;
  private readonly gameStateSubject = new BehaviorSubject<GameState | null>(null);
  readonly gameState$ = this.gameStateSubject.asObservable();

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  load(): GameState | null {
    if (!this.isBrowser) {
      return null;
    }

    const savedState = window.localStorage.getItem(this.storageKey);
    if (savedState === null) {
      this.gameStateSubject.next(null);
      return null;
    }

    const parsedState: unknown = JSON.parse(savedState);
    if (!this.isGameState(parsedState)) {
      throw new Error('A mentett játékállapot formátuma érvénytelen.');
    }

    const aiPlayers = parsedState.players.filter(player => player.isAI);
    const rememberedAiCards =
      parsedState.aiKnownDiscardCards?.length
        ? parsedState.aiKnownDiscardCards
        : aiPlayers.length === 1 &&
            parsedState.lastMove &&
            parsedState.players.some(
              player =>
                player.id === parsedState.lastMove?.playerId && player.isAI
            )
          ? parsedState.lastMove.cards
          : undefined;
    const legacyAiMemory =
      parsedState.aiKnownDiscards === undefined &&
      aiPlayers.length === 1 &&
      rememberedAiCards
        ? [{ playerId: aiPlayers[0].id, cards: rememberedAiCards }]
        : undefined;
    const stateWithoutLegacyMemory = { ...parsedState };
    delete stateWithoutLegacyMemory.aiKnownDiscardCards;

    const restoredState: GameState = {
      ...stateWithoutLegacyMemory,
      ...(parsedState.aiKnownDiscards !== undefined
        ? {}
        : legacyAiMemory
          ? { aiKnownDiscards: legacyAiMemory }
          : {}),
      moveCount:
        parsedState.moveCount ??
        (parsedState.lastMove ? 2 : 0),
    };
    this.gameStateSubject.next(restoredState);
    return restoredState;
  }

  save(gameState: GameState): void {
    if (this.isBrowser) {
      window.localStorage.setItem(this.storageKey, JSON.stringify(gameState));
      this.gameStateSubject.next(gameState);
    }
  }

  clear(): void {
    if (this.isBrowser) {
      window.localStorage.removeItem(this.storageKey);
    }
    this.gameStateSubject.next(null);
  }

  private isGameState(value: unknown): value is GameState {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const state = value as Partial<GameState>;
    return (
      Array.isArray(state.players) &&
      state.players.length > 0 &&
      state.players.every(
        player =>
          typeof player.id === 'string' &&
          typeof player.name === 'string' &&
          typeof player.isAI === 'boolean' &&
          Array.isArray(player.cards) &&
          player.cards.every(
            card =>
              typeof card.suit === 'string' &&
              typeof card.value === 'string'
          )
      ) &&
      Array.isArray(state.discardPile) &&
      state.discardPile.every(
        card =>
          typeof card.suit === 'string' &&
          typeof card.value === 'string'
      ) &&
      (state.gameId === undefined || typeof state.gameId === 'string') &&
      (state.startedAt === undefined || typeof state.startedAt === 'number') &&
      (state.gameDeadline === undefined || typeof state.gameDeadline === 'number') &&
      (state.gamePaused === undefined || typeof state.gamePaused === 'boolean') &&
      (state.pausedAt === undefined || typeof state.pausedAt === 'number') &&
      (state.localTurnLockedAt === undefined ||
        typeof state.localTurnLockedAt === 'number') &&
      (state.challengeRevealStartedAt === undefined ||
        typeof state.challengeRevealStartedAt === 'number') &&
      (state.gamePaused === true) === (state.pausedAt !== undefined) &&
      (state.profileId === undefined || typeof state.profileId === 'string') &&
      (state.rewardProcessed === undefined ||
        typeof state.rewardProcessed === 'boolean') &&
      (state.winnerIds === undefined ||
        (Array.isArray(state.winnerIds) &&
          state.winnerIds.every(id => typeof id === 'string'))) &&
      (state.forfeitedPlayerId === undefined ||
        typeof state.forfeitedPlayerId === 'string') &&
      (state.isDraw === undefined || typeof state.isDraw === 'boolean') &&
      (state.aiKnownDiscards === undefined ||
        (Array.isArray(state.aiKnownDiscards) &&
          state.aiKnownDiscards.every(
            memory =>
              typeof memory.playerId === 'string' &&
              Array.isArray(memory.cards) &&
              memory.cards.every(
                card =>
                  typeof card.suit === 'string' &&
                  typeof card.value === 'string'
              )
          ))) &&
      (state.aiKnownDiscardCards === undefined ||
        (Array.isArray(state.aiKnownDiscardCards) &&
          state.aiKnownDiscardCards.every(
            card =>
              typeof card.suit === 'string' &&
              typeof card.value === 'string'
          ))) &&
      (state.aiBeliefs === undefined ||
        (Array.isArray(state.aiBeliefs) &&
          state.aiBeliefs.every(
            belief =>
              typeof belief.playerId === 'string' &&
              (state.players ?? []).some(
                player => player.id === belief.playerId && player.isAI
              ) &&
              Array.isArray(belief.cards) &&
              belief.cards.every(cardBelief => {
                if (
                  typeof cardBelief.card?.suit !== 'string' ||
                  typeof cardBelief.card?.value !== 'string' ||
                  !Array.isArray(cardBelief.locations) ||
                  typeof cardBelief.discardProbability !== 'number' ||
                  !Number.isFinite(cardBelief.discardProbability) ||
                  cardBelief.discardProbability < 0 ||
                  cardBelief.discardProbability > 1 ||
                  !cardBelief.locations.every(
                    location =>
                      typeof location.playerId === 'string' &&
                      typeof location.probability === 'number' &&
                      Number.isFinite(location.probability) &&
                      location.probability >= 0 &&
                      location.probability <= 1
                  )
                ) {
                  return false;
                }

                const totalProbability =
                  cardBelief.discardProbability +
                  cardBelief.locations.reduce(
                    (total, location) => total + location.probability,
                    0
                  );
                return Math.abs(totalProbability - 1) < 1e-5;
              }) &&
              Array.isArray(belief.lastMoveCardProbabilities) &&
              belief.lastMoveCardProbabilities.every(
                move =>
                  typeof move.card?.suit === 'string' &&
                  typeof move.card?.value === 'string' &&
                  typeof move.probability === 'number' &&
                  Number.isFinite(move.probability) &&
                  move.probability >= 0 &&
                  move.probability <= 1
              )
          ))) &&
      (state.aiDifficulty === undefined ||
        state.aiDifficulty === 'easy' ||
        state.aiDifficulty === 'medium' ||
        state.aiDifficulty === 'hard') &&
      Number.isInteger(state.currentPlayerIndex) &&
      state.currentPlayerIndex! >= 0 &&
      state.currentPlayerIndex! < state.players.length &&
      typeof state.nextCardValue === 'string' &&
      (state.dealerPlayerId === undefined ||
        (typeof state.dealerPlayerId === 'string' &&
          state.players.some(player => player.id === state.dealerPlayerId))) &&
      (state.roundsStarted === undefined ||
        (Number.isInteger(state.roundsStarted) && state.roundsStarted >= 1)) &&
      (state.successfulBluffCount === undefined ||
        (Number.isInteger(state.successfulBluffCount) &&
          state.successfulBluffCount >= 0)) &&
      (state.successfulSvindliCount === undefined ||
        (Number.isInteger(state.successfulSvindliCount) &&
          state.successfulSvindliCount >= 0)) &&
      (state.moveCount === undefined ||
        (Number.isInteger(state.moveCount) && state.moveCount >= 0)) &&
      (state.pendingWinnerId === undefined ||
        typeof state.pendingWinnerId === 'string') &&
      (state.challengeDeadline === undefined ||
        typeof state.challengeDeadline === 'number') &&
      (state.pendingWinnerId === undefined ||
        state.challengeDeadline !== undefined ||
        (Array.isArray(state.localChallengeResponderIds) &&
          state.localChallengeResponderIds.length > 0)) &&
      (state.challengeDeadline === undefined ||
        state.pendingWinnerId !== undefined) &&
      (state.localChallengeResponderIds === undefined ||
        (Array.isArray(state.localChallengeResponderIds) &&
          state.localChallengeResponderIds.length > 0 &&
          Number.isInteger(state.localChallengeResponseIndex) &&
          state.localChallengeResponseIndex! >= 0 &&
          state.localChallengeResponseIndex! <
            state.localChallengeResponderIds.length &&
          new Set(state.localChallengeResponderIds).size ===
            state.localChallengeResponderIds.length &&
          state.localChallengeResponderIds.every(
            id => typeof id === 'string' &&
              state.players?.some(player => player.id === id) &&
              id !== state.lastMove?.playerId
          ))) &&
      (state.localChallengeResponseIndex === undefined ||
        state.localChallengeResponderIds !== undefined) &&
      (state.aiFinalChallengeDeadline === undefined ||
        typeof state.aiFinalChallengeDeadline === 'number') &&
      (state.revealDeadline === undefined ||
        typeof state.revealDeadline === 'number') &&
      (state.pendingChallengerId === undefined ||
        typeof state.pendingChallengerId === 'string') &&
      (state.pendingBluffDetected === undefined ||
        typeof state.pendingBluffDetected === 'boolean') &&
      (state.revealDeadline === undefined) ===
        (state.pendingChallengerId === undefined) &&
      (state.revealDeadline === undefined) ===
        (state.pendingBluffDetected === undefined) &&
      typeof state.gameFinished === 'boolean' &&
      (state.winnerId === undefined || typeof state.winnerId === 'string') &&
      (state.lastMove === undefined ||
        (typeof state.lastMove.playerId === 'string' &&
          typeof state.lastMove.declaredValue === 'string' &&
          Number.isInteger(state.lastMove.count) &&
          Array.isArray(state.lastMove.cards) &&
          state.lastMove.cards.every(
            card =>
              typeof card.suit === 'string' &&
              typeof card.value === 'string'
          ) &&
          typeof state.lastMove.timestamp === 'number'))
    );
  }
}
