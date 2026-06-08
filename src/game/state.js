import { cloneLayout, layoutsEqual, pieceAt } from "./board.js";
import { getLegalDestinations, movePiece } from "./moves.js";
import {
  appendActionRecord,
  createCardAction,
  createMovePieceAction,
  moveLogToActions
} from "./actions.js";
import { getGameMode, MODE_IDS } from "./modes/registry.js?exploration-v1";
import { createCardReplay } from "./replay.js";
import { cloneRun } from "./run.js";
import { createCardResult } from "./scoring.js";
import {
  createGameSeed,
  createRngState,
  runWithRng
} from "./seededRandom.js";
import {
  applyTransformAction,
  cloneTransform,
  IDENTITY_TRANSFORM,
  transformLayout
} from "./transforms.js";

export { createCardResult };

export function createGameState(rngOrOptions = null, maybeOptions = {}) {
  const { rng, options } = resolveCreateGameArgs(rngOrOptions, maybeOptions);
  const mode = getGameMode(options.modeId ?? MODE_IDS.INFINITE);
  const modeOptions = resolveModeOptions(mode, options.modeOptions);
  const seed = options.seed ?? mode.resolveSeed?.(modeOptions) ?? createGameSeed();
  const startedAt = options.startedAt ?? Date.now();
  const initialRngState = options.rngState ?? createRngState(seed);
  const dealResult = createInitialDeal(mode, rng, initialRngState, {
    modeOptions,
    seed,
    startedAt
  });
  const deal = dealResult.deal;

  return markSolved({
    modeId: mode.id,
    modeLabel: mode.label,
    modeOptions,
    seed,
    rngState: dealResult.rngState,
    run: mode.createRun({
      board: deal.board,
      seed,
      startedAt,
      modeOptions,
      deal
    }),
    initialBoard: cloneLayout(deal.board),
    board: cloneLayout(deal.board),
    target: cloneLayout(deal.target),
    targetTransform: cloneTransform(IDENTITY_TRANSFORM),
    starTargets: deal.starTargets,
    moveLimit: deal.moveLimit ?? null,
    selectedPieceId: null,
    legalDestinations: [],
    moves: 0,
    resets: 0,
    optimalMoves: deal.optimalMoves,
    currentCardNumber: 1,
    completedCards: 0,
    currentCardResult: null,
    lastCompletedCard: null,
    completedHistory: [],
    actions: [],
    moveLog: [],
    history: [],
    retrySession: null,
    status: "Lista",
    failed: false,
    solved: false
  });
}

export function selectCell(state, cellIndex) {
  if (state.solved || state.failed || isRunFinished(state)) {
    return state;
  }

  const selectedPieceId = state.selectedPieceId;

  if (selectedPieceId && state.legalDestinations.includes(cellIndex)) {
    return applyBoardMove(state, selectedPieceId, cellIndex);
  }

  const nextPieceId = pieceAt(state.board, cellIndex);

  if (!nextPieceId) {
    return {
      ...state,
      selectedPieceId: null,
      legalDestinations: [],
      status: state.solved ? state.status : "Lista"
    };
  }

  const legalDestinations = getLegalDestinations(state.board, nextPieceId);

  return {
    ...state,
    selectedPieceId: nextPieceId,
    legalDestinations,
    status: legalDestinations.length > 0 ? "Pieza activa" : "Sin salida"
  };
}

export function applyBoardMove(state, pieceId, destination) {
  if (state.solved || state.failed || isRunFinished(state)) {
    return state;
  }

  const origin = state.board[pieceId];
  const nextBoard = movePiece(state.board, pieceId, destination);

  if (!nextBoard) {
    return state;
  }
  const actionRecord = appendActionRecord(
    state,
    createMovePieceAction(pieceId, origin, destination)
  );

  return markSolved({
    ...state,
    board: nextBoard,
    selectedPieceId: null,
    legalDestinations: [],
    moves: state.moves + 1,
    history: [...state.history, snapshot(state)],
    actions: actionRecord.actions,
    moveLog: actionRecord.moveLog,
    status: "Movimiento"
  });
}

export function transformTarget(state, action) {
  if (state.solved || state.failed || isRunFinished(state)) {
    return state;
  }
  const actionRecord = appendActionRecord(state, createCardAction(action));

  return markSolved({
    ...state,
    targetTransform: applyTransformAction(state.targetTransform, action),
    selectedPieceId: null,
    legalDestinations: [],
    moves: state.moves + 1,
    history: [...state.history, snapshot(state)],
    actions: actionRecord.actions,
    moveLog: actionRecord.moveLog,
    status: "Carta"
  });
}

export function undo(state) {
  if (isRunFinished(state)) {
    return state;
  }

  const previous = state.history.at(-1);

  if (!previous) {
    return state;
  }
  const strategicUndo = (state.modeId ?? MODE_IDS.INFINITE) === MODE_IDS.INFINITE;

  return {
    ...state,
    board: cloneLayout(previous.board),
    targetTransform: cloneTransform(previous.targetTransform),
    moves: previous.moves,
    resets: previous.resets,
    selectedPieceId: null,
    legalDestinations: [],
    history: strategicUndo ? [] : state.history.slice(0, -1),
    actions: previous.actions,
    moveLog: previous.moveLog,
    failed: false,
    solved: false,
    currentCardResult: null,
    status: "Deshecho"
  };
}

export function resetGame(state) {
  return markSolved({
    ...state,
    board: cloneLayout(state.initialBoard),
    targetTransform: cloneTransform(IDENTITY_TRANSFORM),
    selectedPieceId: null,
    legalDestinations: [],
    moves: 0,
    resets: (state.resets ?? 0) + 1,
    history: [],
    actions: [],
    moveLog: [],
    currentCardResult: null,
    lastCompletedCard: null,
    status: "Reinicio",
    solved: false
  });
}

export function advanceToNextCard(state, rng = null) {
  if (!state.solved) {
    return state;
  }

  if (state.retrySession) {
    return completeRetry(state);
  }

  const mode = getStateMode(state);
  const completedCard = createCompletedCardEntry(state);
  const completedCards = state.completedCards + 1;
  const currentCardNumber = state.currentCardNumber + 1;
  const run = mode.recordCardCompletion(ensureRun(state, mode), completedCard);

  if (mode.shouldFinishAfterCompletion?.(state, completedCard, run)) {
    return completeModeRun(state, mode, completedCard, run);
  }

  const dealResult = createNextDeal(mode, state, rng);
  const nextDeal = dealResult.deal;

  return {
    ...state,
    modeId: mode.id,
    modeLabel: mode.label,
    modeOptions: { ...(state.modeOptions ?? {}) },
    rngState: dealResult.rngState,
    run,
    initialBoard: cloneLayout(state.board),
    target: cloneLayout(nextDeal.target),
    targetTransform: cloneTransform(IDENTITY_TRANSFORM),
    starTargets: nextDeal.starTargets,
    moveLimit: nextDeal.moveLimit ?? null,
    selectedPieceId: null,
    legalDestinations: [],
    moves: 0,
    resets: 0,
    optimalMoves: nextDeal.optimalMoves,
    currentCardNumber,
    completedCards,
    currentCardResult: null,
    lastCompletedCard: {
      cardNumber: completedCard.cardNumber,
      moves: completedCard.moves,
      objective: completedCard.objective,
      resets: completedCard.resets,
      stars: completedCard.stars,
      secretPurple: completedCard.secretPurple
    },
    completedHistory: [...(state.completedHistory ?? []), completedCard],
    actions: [],
    moveLog: [],
    history: [],
    retrySession: null,
    failed: false,
    solved: false,
    status: "Lista"
  };
}

export function retryCompletedCard(state, cardNumber) {
  const completedCard = (state.completedHistory ?? []).find(
    (card) => card.cardNumber === cardNumber
  );

  if (!completedCard?.initialBoard) {
    return state;
  }

  return markSolved({
    ...state,
    seed: completedCard.seed ?? state.seed,
    initialBoard: cloneLayout(completedCard.initialBoard),
    board: cloneLayout(completedCard.initialBoard),
    target: cloneLayout(completedCard.target),
    targetTransform: cloneTransform(IDENTITY_TRANSFORM),
    starTargets: completedCard.starTargets,
    selectedPieceId: null,
    legalDestinations: [],
    moves: 0,
    resets: completedCard.resets ?? 0,
    optimalMoves: completedCard.objective,
    currentCardNumber: completedCard.cardNumber,
    completedCards: Math.max(0, (completedCard.completedCards ?? completedCard.cardNumber) - 1),
    currentCardResult: null,
    lastCompletedCard: null,
    actions: [],
    moveLog: [],
    history: [],
    retrySession: {
      cardNumber: completedCard.cardNumber,
      returnState: createRetryReturnState(state)
    },
    failed: false,
    solved: false,
    status: "Intento"
  });
}

export function currentTargetLayout(state) {
  return transformLayout(state.target, state.targetTransform);
}

function snapshot(state) {
  return {
    board: cloneLayout(state.board),
    targetTransform: cloneTransform(state.targetTransform),
    moves: state.moves,
    resets: state.resets ?? 0,
    actions: [...(state.actions ?? [])],
    moveLog: [...(state.moveLog ?? [])]
  };
}

function markSolved(state) {
  const solved = layoutsEqual(state.board, currentTargetLayout(state));
  const failed = !solved && hasReachedMoveLimit(state);
  const currentCardResult = solved
    ? state.currentCardResult ?? createCardResult(state.moves, state.starTargets)
    : null;

  return {
    ...state,
    solved,
    failed,
    currentCardResult,
    status: solved ? "Completada" : failed ? "Sin movimientos" : state.status
  };
}

function createCompletedCardEntry(state) {
  const result = state.currentCardResult ?? createCardResult(state.moves, state.starTargets);
  const actions = state.actions?.length
    ? [...state.actions]
    : moveLogToActions(state.moveLog ?? []);

  return {
    seed: state.seed ?? null,
    modeId: state.modeId ?? MODE_IDS.INFINITE,
    modeOptions: { ...(state.modeOptions ?? {}) },
    cardNumber: state.currentCardNumber,
    moves: state.moves,
    resets: state.resets ?? 0,
    objective: state.optimalMoves,
    stars: result.stars,
    secretPurple: result.secretPurple,
    starTargets: state.starTargets,
    moveLimit: state.moveLimit ?? null,
    completedCards: state.completedCards + 1,
    initialBoard: cloneLayout(state.initialBoard),
    target: cloneLayout(state.target),
    targetTransform: cloneTransform(state.targetTransform),
    finalBoard: cloneLayout(state.board),
    actions,
    moveLog: [...(state.moveLog ?? [])],
    replay: createCardReplay({
      seed: state.seed ?? null,
      modeId: state.modeId ?? MODE_IDS.INFINITE,
      cardNumber: state.currentCardNumber,
      initialBoard: state.initialBoard,
      target: state.target,
      initialTargetTransform: IDENTITY_TRANSFORM,
      targetTransform: state.targetTransform,
      finalBoard: state.board,
      starTargets: state.starTargets,
      resets: state.resets ?? 0,
      actions,
      result
    })
  };
}

function completeRetry(state) {
  const retriedCard = createCompletedCardEntry(state);
  const returnState = createRetryReturnState(state.retrySession.returnState);
  const previousCard = (returnState.completedHistory ?? []).find(
    (card) => card.cardNumber === state.retrySession.cardNumber
  );
  const improved = previousCard ? retriedCard.moves < previousCard.moves : true;
  const completedHistory = previousCard
    ? (returnState.completedHistory ?? []).map((card) =>
        card.cardNumber === state.retrySession.cardNumber
          ? mergeRetryCard(card, retriedCard, improved)
          : card
      )
    : [...(returnState.completedHistory ?? []), retriedCard];

  return {
    ...returnState,
    selectedPieceId: null,
    legalDestinations: [],
    completedHistory,
    lastCompletedCard: {
      cardNumber: retriedCard.cardNumber,
      moves: retriedCard.moves,
      objective: retriedCard.objective,
      resets: retriedCard.resets,
      stars: retriedCard.stars,
      secretPurple: retriedCard.secretPurple,
      improved
    },
    currentCardResult: null,
    retrySession: null
  };
}

function completeModeRun(state, mode, completedCard, run) {
  const completedCards = state.completedCards + 1;

  return {
    ...state,
    modeId: mode.id,
    modeLabel: mode.label,
    modeOptions: { ...(state.modeOptions ?? {}) },
    run: {
      ...run,
      status: "finished",
      finishedAt: Date.now(),
      finishReason: "Completada"
    },
    selectedPieceId: null,
    legalDestinations: [],
    completedCards,
    lastCompletedCard: {
      cardNumber: completedCard.cardNumber,
      moves: completedCard.moves,
      objective: completedCard.objective,
      resets: completedCard.resets,
      stars: completedCard.stars,
      secretPurple: completedCard.secretPurple
    },
    completedHistory: [...(state.completedHistory ?? []), completedCard],
    currentCardResult: null,
    actions: [],
    moveLog: [],
    history: [],
    retrySession: null,
    failed: false,
    solved: false,
    status: "Finalizada"
  };
}

function mergeRetryCard(previousCard, retriedCard, improved) {
  if (improved) {
    return retriedCard;
  }

  return {
    ...previousCard,
    resets: retriedCard.resets,
    replay: previousCard.replay
      ? {
          ...previousCard.replay,
          resets: retriedCard.resets
        }
      : previousCard.replay
  };
}

function createRetryReturnState(state) {
  return {
    ...state,
    initialBoard: cloneLayout(state.initialBoard),
    board: cloneLayout(state.board),
    target: cloneLayout(state.target),
    targetTransform: cloneTransform(state.targetTransform),
    starTargets: { ...state.starTargets },
    moveLimit: state.moveLimit ?? null,
    modeId: state.modeId ?? MODE_IDS.INFINITE,
    modeLabel: state.modeLabel,
    modeOptions: { ...(state.modeOptions ?? {}) },
    seed: state.seed,
    rngState: state.rngState,
    run: cloneRun(state.run),
    selectedPieceId: null,
    legalDestinations: [],
    currentCardResult: state.currentCardResult ? { ...state.currentCardResult } : null,
    lastCompletedCard: state.lastCompletedCard ? { ...state.lastCompletedCard } : null,
    completedHistory: [...(state.completedHistory ?? [])],
    resets: state.resets ?? 0,
    actions: [...(state.actions ?? [])],
    moveLog: [...(state.moveLog ?? [])],
    history: [...(state.history ?? [])],
    retrySession: null
  };
}

function getStateMode(state) {
  return getGameMode(state.modeId ?? MODE_IDS.INFINITE);
}

function ensureRun(state, mode) {
  return state.run ?? mode.createRun({
    board: state.initialBoard,
    seed: state.seed,
    modeOptions: state.modeOptions ?? {}
  });
}

function resolveCreateGameArgs(rngOrOptions, maybeOptions) {
  if (typeof rngOrOptions === "function") {
    return {
      rng: rngOrOptions,
      options: maybeOptions ?? {}
    };
  }

  return {
    rng: null,
    options: rngOrOptions ?? maybeOptions ?? {}
  };
}

function createInitialDeal(mode, rng, rngState, context = {}) {
  if (rng) {
    return {
      deal: mode.createInitialDeal(rng, context),
      rngState
    };
  }

  const result = runWithRng(rngState, (nextRandom) =>
    mode.createInitialDeal(nextRandom, context)
  );

  return {
    deal: result.value,
    rngState: result.rngState
  };
}

function createNextDeal(mode, state, rng) {
  const context = {
    modeOptions: state.modeOptions ?? {},
    seed: state.seed,
    run: state.run
  };

  if (rng) {
    return {
      deal: mode.createNextDeal(state.board, rng, context),
      rngState: state.rngState
    };
  }

  const result = runWithRng(
    state.rngState ?? createRngState(state.seed ?? createGameSeed()),
    (nextRandom) => mode.createNextDeal(state.board, nextRandom, context)
  );

  return {
    deal: result.value,
    rngState: result.rngState
  };
}

export function finishRun(state, reason = "Finalizada", finishedAt = Date.now()) {
  const mode = getStateMode(state);
  const run = ensureRun(state, mode);

  return {
    ...state,
    run: {
      ...run,
      status: "finished",
      finishedAt,
      finishReason: reason
    },
    selectedPieceId: null,
    legalDestinations: [],
    status: reason
  };
}

function resolveModeOptions(mode, modeOptions = {}) {
  return mode.resolveOptions?.(modeOptions ?? {}) ?? { ...(modeOptions ?? {}) };
}

function hasReachedMoveLimit(state) {
  return Boolean(state.moveLimit) && state.moves >= state.moveLimit;
}

function isRunFinished(state) {
  return state.run?.status === "finished";
}
