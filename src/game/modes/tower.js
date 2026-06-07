import { createRandomDeal, createRandomTargetDeal, createStarTargets } from "../random.js";
import { createRun, recordRunCardCompletion } from "../run.js";

export const TOWER_MODE_ID = "tower";

export const TOWER_LEVELS = [
  {
    id: "tower-01",
    title: "Entrada",
    label: "Nivel 1",
    seed: "CC-TOWER-01",
    extraMoves: 5
  },
  {
    id: "tower-02",
    title: "Diagonal",
    label: "Nivel 2",
    seed: "CC-TOWER-02",
    extraMoves: 4
  },
  {
    id: "tower-03",
    title: "Espejos",
    label: "Nivel 3",
    seed: "CC-TOWER-03",
    extraMoves: 4
  },
  {
    id: "tower-04",
    title: "Centro",
    label: "Nivel 4",
    seed: "CC-TOWER-04",
    extraMoves: 3
  },
  {
    id: "tower-05",
    title: "Racha",
    label: "Nivel 5",
    seed: "CC-TOWER-05",
    extraMoves: 3
  },
  {
    id: "tower-06",
    title: "Precision",
    label: "Nivel 6",
    seed: "CC-TOWER-06",
    extraMoves: 2
  },
  {
    id: "tower-07",
    title: "Ultimo giro",
    label: "Nivel 7",
    seed: "CC-TOWER-07",
    extraMoves: 2
  },
  {
    id: "tower-08",
    title: "Cumbre",
    label: "Nivel 8",
    seed: "CC-TOWER-08",
    extraMoves: 1
  }
];

export function getTowerLevel(levelId = TOWER_LEVELS[0].id) {
  return TOWER_LEVELS.find((level) => level.id === levelId) ?? TOWER_LEVELS[0];
}

export function normalizeTowerOptions(options = {}) {
  const level = getTowerLevel(options.levelId);

  return {
    levelId: level.id
  };
}

export const towerMode = {
  id: TOWER_MODE_ID,
  label: "Torre",

  resolveOptions(options = {}) {
    return normalizeTowerOptions(options);
  },

  resolveSeed(modeOptions = {}) {
    return getTowerLevel(modeOptions.levelId).seed;
  },

  createInitialDeal(rng = Math.random, context = {}) {
    return applyTowerLevelRules(createRandomDeal(rng), context.modeOptions);
  },

  createNextDeal(board, rng = Math.random, context = {}) {
    return applyTowerLevelRules(createRandomTargetDeal(board, rng), context.modeOptions);
  },

  createRun({ board, seed, startedAt, modeOptions } = {}) {
    const options = normalizeTowerOptions(modeOptions);
    const level = getTowerLevel(options.levelId);

    return {
      ...createRun({
        modeId: TOWER_MODE_ID,
        initialBoard: board,
        seed,
        startedAt
      }),
      levelId: level.id,
      levelLabel: level.label,
      levelTitle: level.title,
      totalCards: 1,
      modeOptions: options
    };
  },

  recordCardCompletion(run, completedCard) {
    return recordRunCardCompletion(run, completedCard);
  },

  shouldFinishAfterCompletion() {
    return true;
  }
};

function applyTowerLevelRules(deal, modeOptions = {}) {
  const level = getTowerLevel(modeOptions.levelId);
  const moveLimit = Math.max(1, deal.optimalMoves + level.extraMoves);

  return {
    ...deal,
    moveLimit,
    starTargets: createStarTargetsWithLimit(deal.optimalMoves, moveLimit)
  };
}

function createStarTargetsWithLimit(optimalMoves, moveLimit) {
  const defaultTargets = createStarTargets(optimalMoves);

  return {
    three: defaultTargets.three,
    two: Math.min(defaultTargets.two, moveLimit),
    one: moveLimit
  };
}
