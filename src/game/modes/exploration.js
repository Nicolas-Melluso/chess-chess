import { createRandomDeal } from "../random.js";
import { createRun, recordRunCardCompletion } from "../run.js";

export const EXPLORATION_MODE_ID = "exploration";

export function normalizeExplorationOptions(options = {}) {
  return {
    mapSeed: String(options.mapSeed ?? "CC-EXPLORE"),
    chestId: String(options.chestId ?? "exp-chest-01"),
    attempt: Math.max(1, Number(options.attempt ?? 1))
  };
}

export const explorationMode = {
  id: EXPLORATION_MODE_ID,
  label: "Exploracion",

  resolveOptions(options = {}) {
    return normalizeExplorationOptions(options);
  },

  resolveSeed(modeOptions = {}) {
    const normalized = normalizeExplorationOptions(modeOptions);
    const chestNumber = normalized.chestId.replace(/\D/g, "") || "1";

    return `CC-EX-${shortSeed(normalized.mapSeed)}-${chestNumber}-${normalized.attempt}`;
  },

  createInitialDeal(rng = Math.random) {
    return createRandomDeal(rng);
  },

  createRun({ board, seed, startedAt, modeOptions } = {}) {
    const normalized = normalizeExplorationOptions(modeOptions);

    return {
      ...createRun({
        modeId: EXPLORATION_MODE_ID,
        initialBoard: board,
        seed,
        startedAt
      }),
      totalCards: 1,
      mapSeed: normalized.mapSeed,
      chestId: normalized.chestId,
      attempt: normalized.attempt,
      modeOptions: normalized
    };
  },

  recordCardCompletion(run, completedCard) {
    return recordRunCardCompletion(run, completedCard);
  },

  shouldFinishAfterCompletion() {
    return true;
  }
};

function shortSeed(seed) {
  return String(seed ?? "")
    .replace(/[^a-z0-9]/gi, "")
    .slice(-4)
    .toUpperCase() || "MAPA";
}
