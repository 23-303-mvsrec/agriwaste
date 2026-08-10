import { describe, expect, it } from 'vitest';
import { calculateNGOPriorityScore, getNGOPriorityLabel } from '@/lib/ngoAnalytics';

describe('NGO dashboard analytics', () => {
  it('calculates deterministic intervention priority from available signals', () => {
    const score = calculateNGOPriorityScore({
      burningRisk: 80,
      residueAvailable: 12,
      farmers: 20,
      participatingFarmers: 5,
      activeInterventions: 1,
    });

    expect(score).toBe(77);
    expect(getNGOPriorityLabel(score)).toBe('urgent');
  });

  it('reduces priority when participation and active interventions improve', () => {
    const score = calculateNGOPriorityScore({
      burningRisk: 50,
      residueAvailable: 4,
      farmers: 20,
      participatingFarmers: 18,
      activeInterventions: 2,
    });

    expect(score).toBe(21);
    expect(getNGOPriorityLabel(score)).toBe('low');
  });
});
