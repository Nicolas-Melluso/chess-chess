import { createRandomDeal, createRandomTargetDeal } from "../random.js";
import { createRun, recordRunCardCompletion } from "../run.js";

export const INFINITE_MODE_ID = "infinite";

export const infiniteMode = {
  id: INFINITE_MODE_ID,
  label: "Infinito",

  resolveOptions() {
    return {};
  },

  createInitialDeal(rng = Math.random) {
    return createRandomDeal(rng);
  },

  createNextDeal(board, rng = Math.random) {
    return createRandomTargetDeal(board, rng);
  },

  createRun({ board, seed, startedAt } = {}) {
    return createRun({
      modeId: INFINITE_MODE_ID,
      initialBoard: board,
      seed,
      startedAt
    });
  },

  recordCardCompletion(run, completedCard) {
    return recordRunCardCompletion(run, completedCard);
  }
};
