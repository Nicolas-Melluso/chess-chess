import { BOARD_SIZE, PIECE_IDS } from "./constants.js";
import { coordFromIndex, indexFromCoord } from "./board.js";

export const IDENTITY_TRANSFORM = Object.freeze({
  rotation: 0,
  flipH: false,
  flipV: false
});

export const TARGET_ACTIONS = ["rotateCW", "rotateCCW", "flipH", "flipV"];

const CANONICAL_TRANSFORMS = Object.freeze([
  { rotation: 0, flipH: false, flipV: false },
  { rotation: 1, flipH: false, flipV: false },
  { rotation: 2, flipH: false, flipV: false },
  { rotation: 3, flipH: false, flipV: false },
  { rotation: 0, flipH: true, flipV: false },
  { rotation: 0, flipH: false, flipV: true },
  { rotation: 1, flipH: true, flipV: false },
  { rotation: 1, flipH: false, flipV: true }
]);

export function cloneTransform(transform) {
  return withActionTrail(canonicalTransform(transform), transform?.actions ?? []);
}

export function transformKey(transform) {
  const canonical = canonicalTransform(transform);
  return `${canonical.rotation}:${canonical.flipH ? 1 : 0}:${canonical.flipV ? 1 : 0}`;
}

export function transformLabel(transform) {
  const canonical = canonicalTransform(transform);
  const actionLabel = transformActionTrailLabel(transform);

  if (actionLabel) {
    return actionLabel;
  }

  const parts = [];

  if (canonical.rotation === 1) {
    parts.push("+90&deg;");
  }

  if (canonical.rotation === 2) {
    parts.push("180&deg;");
  }

  if (canonical.rotation === 3) {
    parts.push("-90&deg;");
  }

  if (canonical.flipH) {
    parts.push("H");
  }

  if (canonical.flipV) {
    parts.push("V");
  }

  return parts.length > 0 ? parts.join(" + ") : "Base";
}

export function applyTransformAction(transform, action) {
  const actionTransform = transformForAction(action);

  if (!actionTransform) {
    return cloneTransform(transform);
  }

  return withActionTrail(
    composeTransforms(actionTransform, transform),
    appendActionTrail(transform?.actions ?? [], action)
  );
}

export function transformCell(cellIndex, transform) {
  return rawTransformCell(cellIndex, canonicalTransform(transform));
}

export function transformLayout(layout, transform) {
  return Object.fromEntries(
    PIECE_IDS.map((pieceId) => [pieceId, transformCell(layout[pieceId], transform)])
  );
}

export function invertTransformLayout(layout, transform) {
  const inverse = {};

  for (const pieceId of PIECE_IDS) {
    const targetCell = layout[pieceId];

    for (let cell = 0; cell < BOARD_SIZE * BOARD_SIZE; cell += 1) {
      if (transformCell(cell, transform) === targetCell) {
        inverse[pieceId] = cell;
        break;
      }
    }
  }

  return inverse;
}

export function listUsefulTransforms() {
  return CANONICAL_TRANSFORMS.map((transform) => ({ ...transform }));
}

function rawTransformCell(cellIndex, transform) {
  let { row, col } = coordFromIndex(cellIndex);

  if (transform.flipH) {
    col = BOARD_SIZE - 1 - col;
  }

  if (transform.flipV) {
    row = BOARD_SIZE - 1 - row;
  }

  for (let turn = 0; turn < transform.rotation; turn += 1) {
    const rotatedRow = col;
    const rotatedCol = BOARD_SIZE - 1 - row;
    row = rotatedRow;
    col = rotatedCol;
  }

  return indexFromCoord(row, col);
}

function transformForAction(action) {
  if (action === "rotate" || action === "rotateCW") {
    return { rotation: 1, flipH: false, flipV: false };
  }

  if (action === "rotateCCW") {
    return { rotation: 3, flipH: false, flipV: false };
  }

  if (action === "flipH") {
    return { rotation: 0, flipH: true, flipV: false };
  }

  if (action === "flipV") {
    return { rotation: 0, flipH: false, flipV: true };
  }

  return null;
}

function composeTransforms(outerTransform, innerTransform) {
  const outer = canonicalTransform(outerTransform);
  const inner = canonicalTransform(innerTransform);
  const composedKey = allTransformCells()
    .map((cellIndex) => rawTransformCell(rawTransformCell(cellIndex, inner), outer))
    .join(",");
  const composedTransform = CANONICAL_TRANSFORMS.find(
    (candidate) => transformMappingKey(candidate) === composedKey
  ) ?? CANONICAL_TRANSFORMS[0];

  return { ...composedTransform };
}

function canonicalTransform(transform) {
  const normalized = {
    rotation: normalizeRotation(transform?.rotation ?? 0),
    flipH: Boolean(transform?.flipH),
    flipV: Boolean(transform?.flipV)
  };
  const normalizedKey = transformMappingKey(normalized);

  return CANONICAL_TRANSFORMS.find(
    (candidate) => transformMappingKey(candidate) === normalizedKey
  ) ?? CANONICAL_TRANSFORMS[0];
}

function transformMappingKey(transform) {
  return allTransformCells()
    .map((cellIndex) => rawTransformCell(cellIndex, transform))
    .join(",");
}

function allTransformCells() {
  return Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => index);
}

function normalizeRotation(rotation) {
  return ((rotation % 4) + 4) % 4;
}

function appendActionTrail(actions, action) {
  const nextActions = [...actions];
  const previousAction = nextActions.at(-1);

  if (
    (previousAction === "rotateCW" && action === "rotateCCW") ||
    (previousAction === "rotateCCW" && action === "rotateCW") ||
    (previousAction === "flipH" && action === "flipH") ||
    (previousAction === "flipV" && action === "flipV")
  ) {
    nextActions.pop();
    return nextActions;
  }

  nextActions.push(action === "rotate" ? "rotateCW" : action);
  return nextActions;
}

function withActionTrail(transform, actions) {
  const filteredActions = actions.filter((action) => TARGET_ACTIONS.includes(action));

  if (filteredActions.length === 0) {
    return { ...transform };
  }

  return {
    ...transform,
    actions: filteredActions
  };
}

function transformActionTrailLabel(transform) {
  const actions = transform?.actions ?? [];

  if (actions.length === 0 || actions.every((action) => action === "rotateCW" || action === "rotateCCW")) {
    return "";
  }

  return actions.map(transformActionLabel).join(" + ");
}

function transformActionLabel(action) {
  const labels = {
    rotateCW: "+90&deg;",
    rotateCCW: "-90&deg;",
    flipH: "H",
    flipV: "V"
  };

  return labels[action] ?? "";
}
