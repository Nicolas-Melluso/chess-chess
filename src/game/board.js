import { BOARD_SIZE, CELL_COUNT, PIECE_IDS } from "./constants.js";

export function coordFromIndex(index) {
  return {
    row: Math.floor(index / BOARD_SIZE),
    col: index % BOARD_SIZE
  };
}

export function indexFromCoord(row, col) {
  return row * BOARD_SIZE + col;
}

export function isInsideBoard(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function cloneLayout(layout) {
  return Object.fromEntries(PIECE_IDS.map((pieceId) => [pieceId, layout[pieceId]]));
}

export function layoutKey(layout) {
  return PIECE_IDS.map((pieceId) => layout[pieceId]).join(",");
}

export function layoutsEqual(left, right) {
  return PIECE_IDS.every((pieceId) => left[pieceId] === right[pieceId]);
}

export function occupiedCells(layout) {
  return new Set(PIECE_IDS.map((pieceId) => layout[pieceId]));
}

export function pieceAt(layout, cellIndex) {
  return PIECE_IDS.find((pieceId) => layout[pieceId] === cellIndex) ?? null;
}

export function allCells() {
  return Array.from({ length: CELL_COUNT }, (_, index) => index);
}

export function validateLayout(layout) {
  const seen = new Set();

  for (const pieceId of PIECE_IDS) {
    const cell = layout[pieceId];

    if (!Number.isInteger(cell) || cell < 0 || cell >= CELL_COUNT) {
      return false;
    }

    if (seen.has(cell)) {
      return false;
    }

    seen.add(cell);
  }

  return true;
}
