export const BOARD_SIZE = 3;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

export const PIECES = [
  {
    id: "rook",
    name: "Torre",
    shortName: "T",
    role: "line"
  },
  {
    id: "bishop",
    name: "Alfil",
    shortName: "A",
    role: "diagonal"
  },
  {
    id: "knight",
    name: "Caballo",
    shortName: "C",
    role: "knight"
  },
  {
    id: "queen",
    name: "Reina",
    shortName: "Q",
    role: "queen"
  },
  {
    id: "king",
    name: "Rey",
    shortName: "K",
    role: "king"
  }
];

export const PIECE_IDS = PIECES.map((piece) => piece.id);

export const PIECE_BY_ID = Object.fromEntries(
  PIECES.map((piece) => [piece.id, piece])
);

export const EMPTY_CELL = null;
