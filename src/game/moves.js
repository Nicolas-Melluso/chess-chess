import { BOARD_SIZE, PIECE_IDS } from "./constants.js";
import {
  cloneLayout,
  coordFromIndex,
  indexFromCoord,
  isInsideBoard,
  occupiedCells
} from "./board.js";

const ORTHOGONAL_DIRECTIONS = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1]
];

const DIAGONAL_DIRECTIONS = [
  [-1, -1],
  [-1, 1],
  [1, 1],
  [1, -1]
];

const KNIGHT_OFFSETS = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1]
];

const MOVE_SETS = {
  rook: {
    directions: ORTHOGONAL_DIRECTIONS,
    maxSteps: BOARD_SIZE - 1
  },
  bishop: {
    directions: DIAGONAL_DIRECTIONS,
    maxSteps: BOARD_SIZE - 1
  },
  knight: {
    directions: KNIGHT_OFFSETS,
    maxSteps: 1
  },
  queen: {
    directions: [...ORTHOGONAL_DIRECTIONS, ...DIAGONAL_DIRECTIONS],
    maxSteps: BOARD_SIZE - 1
  },
  king: {
    directions: [...ORTHOGONAL_DIRECTIONS, ...DIAGONAL_DIRECTIONS],
    maxSteps: 1
  }
};

export function getLegalDestinations(layout, pieceId) {
  const moveSet = MOVE_SETS[pieceId];
  const startCell = layout[pieceId];

  if (!moveSet || startCell === undefined) {
    return [];
  }

  const occupied = occupiedCells(layout);
  const start = coordFromIndex(startCell);
  const destinations = [];

  for (const [rowDelta, colDelta] of moveSet.directions) {
    for (let step = 1; step <= moveSet.maxSteps; step += 1) {
      const nextRow = start.row + rowDelta * step;
      const nextCol = start.col + colDelta * step;

      if (!isInsideBoard(nextRow, nextCol)) {
        break;
      }

      const nextCell = indexFromCoord(nextRow, nextCol);

      if (occupied.has(nextCell)) {
        break;
      }

      destinations.push(nextCell);
    }
  }

  return destinations;
}

export function getAllLegalMoves(layout) {
  return PIECE_IDS.flatMap((pieceId) =>
    getLegalDestinations(layout, pieceId).map((destination) => ({
      pieceId,
      destination
    }))
  );
}

export function movePiece(layout, pieceId, destination) {
  const legalDestinations = getLegalDestinations(layout, pieceId);

  if (!legalDestinations.includes(destination)) {
    return null;
  }

  return {
    ...cloneLayout(layout),
    [pieceId]: destination
  };
}
