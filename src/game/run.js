import { cloneLayout } from "./board.js";
import { calculateEfficiency } from "./scoring.js";

export function createRun({
  modeId,
  initialBoard,
  seed = null,
  id = createRunId(),
  startedAt = Date.now()
}) {
  return {
    id,
    modeId,
    seed,
    status: "active",
    startedAt,
    initialBoard: cloneLayout(initialBoard),
    completedCards: 0,
    totalMoves: 0,
    totalResets: 0,
    totalStars: 0,
    perfectCards: 0,
    currentPerfectStreak: 0,
    bestPerfectStreak: 0,
    averageEfficiency: 1
  };
}

export function recordRunCardCompletion(run, completedCard) {
  const completedCards = (run.completedCards ?? 0) + 1;
  const totalMoves = (run.totalMoves ?? 0) + completedCard.moves;
  const totalResets = (run.totalResets ?? 0) + (completedCard.resets ?? 0);
  const totalStars = (run.totalStars ?? 0) + completedCard.stars;
  const isPerfect = completedCard.stars === 3;
  const currentPerfectStreak = isPerfect
    ? (run.currentPerfectStreak ?? 0) + 1
    : 0;
  const bestPerfectStreak = Math.max(
    run.bestPerfectStreak ?? 0,
    currentPerfectStreak
  );
  const previousEfficiencyTotal =
    (run.averageEfficiency ?? 1) * (run.completedCards ?? 0);
  const currentEfficiency = calculateEfficiency(
    completedCard.moves,
    completedCard.objective
  );

  return {
    ...run,
    completedCards,
    totalMoves,
    totalResets,
    totalStars,
    perfectCards: (run.perfectCards ?? 0) + Number(isPerfect),
    currentPerfectStreak,
    bestPerfectStreak,
    averageEfficiency:
      (previousEfficiencyTotal + currentEfficiency) / completedCards,
    lastCompletedCardNumber: completedCard.cardNumber
  };
}

export function cloneRun(run) {
  if (!run) {
    return null;
  }

  return {
    ...run,
    initialBoard: cloneLayout(run.initialBoard)
  };
}

function createRunId() {
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
