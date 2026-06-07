import { allCells, cloneLayout } from "./board.js";
import { BOARD_SIZE, PIECE_IDS } from "./constants.js";
import { getAllLegalMoves, movePiece } from "./moves.js";
import { findMinimumSolution } from "./solver.js";
import {
  IDENTITY_TRANSFORM,
  invertTransformLayout,
  listUsefulTransforms
} from "./transforms.js";

export function randomInt(min, max, rng = Math.random) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function shuffle(values, rng = Math.random) {
  const result = [...values];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
}

export function createRandomLayout(rng = Math.random) {
  const cells = shuffle(allCells(), rng);
  keepKnightOutOfCenterTrap(cells);

  return Object.fromEntries(
    PIECE_IDS.map((pieceId, index) => [pieceId, cells[index]])
  );
}

export function createRandomTransform(rng = Math.random) {
  const transforms = listUsefulTransforms();
  return transforms[randomInt(0, transforms.length - 1, rng)] ?? IDENTITY_TRANSFORM;
}

export function createRandomDeal(rng = Math.random) {
  const board = createRandomLayout(rng);

  return {
    board,
    ...createRandomTargetDeal(board, rng)
  };
}

export function createRandomTargetDeal(startLayout, rng = Math.random) {
  const board = cloneLayout(startLayout);

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const deal = createRandomTargetCandidate(board, rng);

    if (deal.optimalMoves > 0) {
      return deal;
    }
  }

  return createFallbackTargetDeal(board);
}

export function createStarTargets(optimalMoves) {
  return {
    three: optimalMoves,
    two: optimalMoves + 2,
    one: optimalMoves + 4
  };
}

function createRandomTargetCandidate(board, rng) {
  const targetPose = createReachablePose(board, rng);
  const hiddenTransform = createRandomTransform(rng);
  const target = invertTransformLayout(targetPose.layout, hiddenTransform);
  const parMoves = targetPose.moves + transformActionCost(hiddenTransform);
  const solution = findMinimumSolution(board, target);
  const optimalMoves = solution?.moves ?? Math.max(1, parMoves);

  return {
    target,
    optimalMoves,
    starTargets: createStarTargets(optimalMoves)
  };
}

function createFallbackTargetDeal(board) {
  const fallbackMove = getAllLegalMoves(board)[0];

  if (!fallbackMove) {
    return {
      target: cloneLayout(board),
      optimalMoves: 0,
      starTargets: createStarTargets(0)
    };
  }

  const target = movePiece(board, fallbackMove.pieceId, fallbackMove.destination);
  const solution = findMinimumSolution(board, target);
  const optimalMoves = solution?.moves ?? 1;

  return {
    target,
    optimalMoves,
    starTargets: createStarTargets(optimalMoves)
  };
}

function createReachablePose(startLayout, rng) {
  let layout = cloneLayout(startLayout);
  let previousKey = "";
  const walkLength = randomInt(3, 7, rng);
  let moves = 0;

  for (let step = 0; step < walkLength; step += 1) {
    const legalMoves = shuffle(getAllLegalMoves(layout), rng);
    const selectedMove =
      legalMoves.find((move) => {
        const candidate = movePiece(layout, move.pieceId, move.destination);
        return candidate && JSON.stringify(candidate) !== previousKey;
      }) ?? legalMoves[0];

    if (!selectedMove) {
      break;
    }

    previousKey = JSON.stringify(layout);
    layout = movePiece(layout, selectedMove.pieceId, selectedMove.destination);
    moves += 1;
  }

  return {
    layout,
    moves
  };
}

function transformActionCost(transform) {
  const rotationCost = Math.min(transform.rotation, (4 - transform.rotation) % 4);
  return rotationCost + Number(transform.flipH) + Number(transform.flipV);
}

function keepKnightOutOfCenterTrap(cells) {
  const knightIndex = PIECE_IDS.indexOf("knight");
  const centerCell = Math.floor((BOARD_SIZE * BOARD_SIZE) / 2);

  if (cells[knightIndex] !== centerCell) {
    return;
  }

  const swapIndex = cells.findIndex((cell, index) => index !== knightIndex && cell !== centerCell);
  [cells[knightIndex], cells[swapIndex]] = [cells[swapIndex], cells[knightIndex]];
}
