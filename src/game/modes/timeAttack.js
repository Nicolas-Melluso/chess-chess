import { createRandomDeal, createRandomTargetDeal } from "../random.js";
import { createRun, recordRunCardCompletion } from "../run.js";

export const TIME_ATTACK_MODE_ID = "timeAttack";

export const TIME_ATTACK_DURATIONS = [
  { seconds: 120, label: "2 minutos", shortLabel: "2 min" },
  { seconds: 300, label: "5 minutos", shortLabel: "5 min" },
  { seconds: 600, label: "10 minutos", shortLabel: "10 min" }
];

export function normalizeTimeAttackOptions(options = {}) {
  const durationSeconds = Number(options.durationSeconds);
  const selectedDuration =
    TIME_ATTACK_DURATIONS.find((duration) => duration.seconds === durationSeconds) ??
    TIME_ATTACK_DURATIONS[0];

  return {
    durationSeconds: selectedDuration.seconds
  };
}

export function getTimeAttackDuration(durationSeconds) {
  return (
    TIME_ATTACK_DURATIONS.find((duration) => duration.seconds === durationSeconds) ??
    TIME_ATTACK_DURATIONS[0]
  );
}

export const timeAttackMode = {
  id: TIME_ATTACK_MODE_ID,
  label: "Contra reloj",

  resolveOptions(options = {}) {
    return normalizeTimeAttackOptions(options);
  },

  createInitialDeal(rng = Math.random) {
    return createRandomDeal(rng);
  },

  createNextDeal(board, rng = Math.random) {
    return createRandomTargetDeal(board, rng);
  },

  createRun({ board, seed, startedAt, modeOptions } = {}) {
    const options = normalizeTimeAttackOptions(modeOptions);
    const startTime = startedAt ?? Date.now();

    return {
      ...createRun({
        modeId: TIME_ATTACK_MODE_ID,
        initialBoard: board,
        seed,
        startedAt: startTime
      }),
      durationSeconds: options.durationSeconds,
      deadlineAt: startTime + options.durationSeconds * 1000,
      modeOptions: options
    };
  },

  recordCardCompletion(run, completedCard) {
    return recordRunCardCompletion(run, completedCard);
  }
};
