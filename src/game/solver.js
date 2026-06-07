import { cloneLayout, layoutKey } from "./board.js";
import { getAllLegalMoves, movePiece } from "./moves.js";
import {
  listUsefulTransforms,
  transformLayout
} from "./transforms.js";

export function findMinimumSolution(startLayout, targetLayout) {
  const targetCosts = targetTransformCosts(targetLayout);
  const queue = [
    {
      board: cloneLayout(startLayout),
      moves: 0
    }
  ];
  const visited = new Set([layoutKey(queue[0].board)]);
  let bestMoves = Number.POSITIVE_INFINITY;

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const state = queue[cursor];
    const transformCost = targetCosts.get(layoutKey(state.board));

    if (transformCost !== undefined) {
      bestMoves = Math.min(bestMoves, state.moves + transformCost);
    }

    if (state.moves >= bestMoves) {
      continue;
    }

    for (const move of getAllLegalMoves(state.board)) {
      const nextBoard = movePiece(state.board, move.pieceId, move.destination);
      const nextState = {
        board: nextBoard,
        moves: state.moves + 1
      };
      enqueueIfFresh(queue, visited, nextState);
    }
  }

  return Number.isFinite(bestMoves) ? { moves: bestMoves } : null;
}

function enqueueIfFresh(queue, visited, state) {
  const key = layoutKey(state.board);

  if (visited.has(key)) {
    return;
  }

  visited.add(key);
  queue.push(state);
}

function targetTransformCosts(targetLayout) {
  const costs = new Map();

  for (const transform of listUsefulTransforms()) {
    const key = layoutKey(transformLayout(targetLayout, transform));
    const cost = transformActionCost(transform);
    const previousCost = costs.get(key);

    if (previousCost === undefined || cost < previousCost) {
      costs.set(key, cost);
    }
  }

  return costs;
}

function transformActionCost(transform) {
  const rotationCost = Math.min(transform.rotation, (4 - transform.rotation) % 4);
  return rotationCost + Number(transform.flipH) + Number(transform.flipV);
}
