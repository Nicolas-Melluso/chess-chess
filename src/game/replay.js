import { cloneLayout, layoutsEqual } from "./board.js";
import { ACTION_TYPES, isCardActionType } from "./actions.js";
import { movePiece } from "./moves.js";
import { createCardResult } from "./scoring.js";
import {
  applyTransformAction,
  cloneTransform,
  IDENTITY_TRANSFORM,
  transformKey,
  transformLayout
} from "./transforms.js";

export function createCardReplay({
  seed = null,
  modeId,
  cardNumber,
  initialBoard,
  target,
  initialTargetTransform = IDENTITY_TRANSFORM,
  targetTransform,
  finalBoard,
  starTargets,
  resets = 0,
  actions,
  result
}) {
  return {
    version: 1,
    seed,
    modeId,
    cardNumber,
    initialBoard: cloneLayout(initialBoard),
    target: cloneLayout(target),
    initialTargetTransform: cloneTransform(initialTargetTransform),
    finalTargetTransform: cloneTransform(targetTransform),
    targetTransform: { ...targetTransform },
    finalBoard: finalBoard ? cloneLayout(finalBoard) : null,
    starTargets: { ...starTargets },
    resets,
    actions: actions.map((action) => ({ ...action })),
    result: { ...result }
  };
}

export function replayCard(replay) {
  const initialTargetTransform = replay.initialTargetTransform ?? IDENTITY_TRANSFORM;
  const steps = [];
  let board = cloneLayout(replay.initialBoard);
  let targetTransform = cloneTransform(initialTargetTransform);
  let valid = true;
  let error = null;

  for (let index = 0; index < replay.actions.length; index += 1) {
    const action = replay.actions[index];
    const expectedMoveNumber = index + 1;

    if (action.moveNumber !== undefined && action.moveNumber !== expectedMoveNumber) {
      valid = false;
      error = `Action ${expectedMoveNumber} has moveNumber ${action.moveNumber}`;
      break;
    }

    const applied = applyReplayAction({ board, targetTransform }, action);

    if (!applied.valid) {
      valid = false;
      error = applied.error;
      break;
    }

    board = applied.board;
    targetTransform = applied.targetTransform;
    steps.push({
      moveNumber: expectedMoveNumber,
      action: { ...action },
      board: cloneLayout(board),
      targetTransform: cloneTransform(targetTransform),
      solved: layoutsEqual(board, transformLayout(replay.target, targetTransform))
    });
  }

  const targetLayout = transformLayout(replay.target, targetTransform);
  const solved = valid && layoutsEqual(board, targetLayout);
  const result = createCardResult(replay.actions.length, replay.starTargets);
  const finalBoardMatches = replay.finalBoard
    ? layoutsEqual(board, replay.finalBoard)
    : true;
  const finalTargetTransform = replay.finalTargetTransform ?? replay.targetTransform;
  const transformMatches = finalTargetTransform
    ? transformKey(targetTransform) === transformKey(finalTargetTransform)
    : true;
  const resultMatches = replay.result
    ? replay.result.moves === result.moves &&
      replay.result.stars === result.stars &&
      replay.result.secretPurple === result.secretPurple
    : true;

  return {
    valid,
    error,
    solved,
    board,
    targetLayout,
    targetTransform,
    moves: replay.actions.length,
    resets: replay.resets ?? 0,
    result,
    steps,
    finalBoardMatches,
    transformMatches,
    resultMatches,
    verified: valid && solved && finalBoardMatches && transformMatches && resultMatches
  };
}

export function validateCardReplay(replay) {
  return replayCard(replay).verified;
}

function applyReplayAction(state, action) {
  if (action.type === ACTION_TYPES.MOVE_PIECE) {
    if (state.board[action.pieceId] !== action.from) {
      return {
        ...state,
        valid: false,
        error: `${action.pieceId} is not at ${action.from}`
      };
    }

    const board = movePiece(state.board, action.pieceId, action.to);

    if (!board) {
      return {
        ...state,
        valid: false,
        error: `${action.pieceId} cannot move to ${action.to}`
      };
    }

    return {
      board,
      targetTransform: state.targetTransform,
      valid: true
    };
  }

  if (isCardActionType(action.type)) {
    return {
      board: state.board,
      targetTransform: applyTransformAction(state.targetTransform, action.type),
      valid: true
    };
  }

  return {
    ...state,
    valid: false,
    error: `Unknown action type: ${action.type}`
  };
}
