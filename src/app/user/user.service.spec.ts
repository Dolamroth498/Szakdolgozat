import { calculateWinReward } from './user.service';

describe('calculateWinReward', () => {
  it('grants 15 coins and 15 points for a local human win', () => {
    expect(calculateWinReward('win', 'human')).toEqual({ coins: 15, points: 15 });
  });

  it('grants only the existing 15 coins for an AI-game win', () => {
    expect(calculateWinReward('win', 'computer')).toEqual({ coins: 15, points: 0 });
  });

  it('grants no reward for a loss or draw', () => {
    expect(calculateWinReward('loss', 'human')).toEqual({ coins: 0, points: 0 });
    expect(calculateWinReward('draw', 'human')).toEqual({ coins: 0, points: 0 });
  });
});
