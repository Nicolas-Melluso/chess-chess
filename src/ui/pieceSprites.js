import { PIECE_BY_ID } from "../game/constants.js";

const PIECE_SPRITE_PATHS = {
  rook: "./src/assets/pieces/rook.svg",
  bishop: "./src/assets/pieces/bishop.svg",
  knight: "./src/assets/pieces/knight.svg",
  queen: "./src/assets/pieces/queen.svg",
  king: "./src/assets/pieces/king.svg"
};

export function renderPieceSprite(pieceId, options = {}) {
  const piece = PIECE_BY_ID[pieceId];
  const sizeClass = options.compact ? "piece-sprite--compact" : "";
  const title = piece ? piece.name : "Pieza";
  const spritePath = PIECE_SPRITE_PATHS[pieceId];

  return `
    <img
      class="piece-sprite piece-sprite--${pieceId} ${sizeClass}"
      src="${spritePath}"
      alt="${title}"
      aria-label="${title}"
      draggable="false"
    />
  `;
}
