export type NGOPriorityInput = {
  burningRisk: number;
  residueAvailable: number;
  farmers: number;
  participatingFarmers: number;
  activeInterventions: number;
};

export const calculateNGOPriorityScore = ({
  burningRisk,
  residueAvailable,
  farmers,
  participatingFarmers,
  activeInterventions,
}: NGOPriorityInput) => {
  const participationGap = farmers > 0 ? ((farmers - participatingFarmers) / farmers) * 30 : 0;
  const rawScore = burningRisk * 0.55 + Math.min(30, residueAvailable * 1.5) + participationGap - activeInterventions * 8;

  return Math.min(100, Math.max(0, Math.round(rawScore)));
};

export const getNGOPriorityLabel = (score: number) => {
  if (score >= 75) return 'urgent';
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
};
