import { createRandomDeal, createRandomTargetDeal, createStarTargets } from "../random.js";
import { createRun, recordRunCardCompletion } from "../run.js";

export const TOWER_MODE_ID = "tower";

export const TOWER_LEVELS = [
  {
    id: "tower-01",
    title: "Entrada",
    label: "Nivel 1",
    chapter: "Tierra",
    story: "El peon empieza el ascenso desde la base.",
    seed: "CC-TOWER-01",
    extraMoves: 5
  },
  {
    id: "tower-02",
    title: "Raices",
    label: "Nivel 2",
    chapter: "Tierra",
    story: "Las primeras rutas obligan a leer el tablero.",
    seed: "CC-TOWER-02",
    extraMoves: 5
  },
  {
    id: "tower-03",
    title: "Diagonal",
    label: "Nivel 3",
    chapter: "Bosque",
    story: "El camino se abre con alfiles y diagonales cortas.",
    seed: "CC-TOWER-03",
    extraMoves: 4
  },
  {
    id: "tower-04",
    title: "Espejos",
    label: "Nivel 4",
    chapter: "Bosque",
    story: "La carta empieza a pedir giros y reflejos precisos.",
    seed: "CC-TOWER-04",
    extraMoves: 4
  },
  {
    id: "tower-05",
    title: "Centro",
    label: "Nivel 5",
    chapter: "Ruinas",
    story: "El centro del tablero pesa mas en cada decision.",
    seed: "CC-TOWER-05",
    extraMoves: 3
  },
  {
    id: "tower-06",
    title: "Racha",
    label: "Nivel 6",
    chapter: "Ruinas",
    story: "Encadenar buenas lecturas empieza a importar.",
    seed: "CC-TOWER-06",
    extraMoves: 3
  },
  {
    id: "tower-07",
    title: "Precision",
    label: "Nivel 7",
    chapter: "Muralla",
    story: "Cada reinicio y cada movimiento empiezan a doler.",
    seed: "CC-TOWER-07",
    extraMoves: 2
  },
  {
    id: "tower-08",
    title: "Viento",
    label: "Nivel 8",
    chapter: "Muralla",
    story: "Los cambios de carta se vuelven parte del ritmo.",
    seed: "CC-TOWER-08",
    extraMoves: 2
  },
  {
    id: "tower-09",
    title: "Puente alto",
    label: "Nivel 9",
    chapter: "Nubes",
    story: "El tablero pide rutas mas limpias para seguir subiendo.",
    seed: "CC-TOWER-09",
    extraMoves: 2
  },
  {
    id: "tower-10",
    title: "Camara eco",
    label: "Nivel 10",
    chapter: "Nubes",
    story: "Las posiciones se parecen, pero no se resuelven igual.",
    seed: "CC-TOWER-10",
    extraMoves: 1
  },
  {
    id: "tower-11",
    title: "Ultimo giro",
    label: "Nivel 11",
    chapter: "Cima",
    story: "La carta correcta puede ahorrar toda una secuencia.",
    seed: "CC-TOWER-11",
    extraMoves: 1
  },
  {
    id: "tower-12",
    title: "Cumbre",
    label: "Nivel 12",
    chapter: "Cima",
    story: "El primer tramo termina con una solucion casi exacta.",
    seed: "CC-TOWER-12",
    extraMoves: 1
  }
];

export function getTowerLevel(levelId = TOWER_LEVELS[0].id) {
  return TOWER_LEVELS.find((level) => level.id === levelId) ?? TOWER_LEVELS[0];
}

export function getTowerMaxStars() {
  return TOWER_LEVELS.length * 3;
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
