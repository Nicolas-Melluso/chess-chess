export const ACTION_TYPES = {
  MOVE_PIECE: "movePiece",
  ROTATE_CW: "rotateCW",
  ROTATE_CCW: "rotateCCW",
  FLIP_H: "flipH",
  FLIP_V: "flipV"
};

const CARD_ACTION_TYPES = new Set([
  ACTION_TYPES.ROTATE_CW,
  ACTION_TYPES.ROTATE_CCW,
  ACTION_TYPES.FLIP_H,
  ACTION_TYPES.FLIP_V
]);

export function isCardActionType(actionType) {
  return CARD_ACTION_TYPES.has(actionType);
}

export function createMovePieceAction(pieceId, from, to) {
  return {
    type: ACTION_TYPES.MOVE_PIECE,
    pieceId,
    from,
    to
  };
}

export function createCardAction(action) {
  if (!CARD_ACTION_TYPES.has(action)) {
    throw new Error(`Unknown card action: ${action}`);
  }

  return {
    type: action
  };
}

export function appendActionRecord(state, action) {
  const moveNumber = state.moves + 1;
  const actionRecord = {
    ...action,
    moveNumber
  };

  return {
    actions: [...(state.actions ?? []), actionRecord],
    moveLog: [
      ...(state.moveLog ?? []),
      actionToMoveLogEntry(actionRecord)
    ]
  };
}

export function actionToMoveLogEntry(action) {
  if (action.type === ACTION_TYPES.MOVE_PIECE) {
    return {
      type: "piece",
      pieceId: action.pieceId,
      from: action.from,
      to: action.to,
      moveNumber: action.moveNumber
    };
  }

  if (CARD_ACTION_TYPES.has(action.type)) {
    return {
      type: "card",
      action: action.type,
      moveNumber: action.moveNumber
    };
  }

  throw new Error(`Cannot convert action to move log: ${action.type}`);
}

export function moveLogEntryToAction(entry) {
  if (entry.type === "piece") {
    return {
      type: ACTION_TYPES.MOVE_PIECE,
      pieceId: entry.pieceId,
      from: entry.from,
      to: entry.to,
      moveNumber: entry.moveNumber
    };
  }

  if (entry.type === "card") {
    return {
      type: entry.action,
      moveNumber: entry.moveNumber
    };
  }

  throw new Error(`Cannot convert move log entry to action: ${entry.type}`);
}

export function moveLogToActions(moveLog = []) {
  return moveLog.map(moveLogEntryToAction);
}
