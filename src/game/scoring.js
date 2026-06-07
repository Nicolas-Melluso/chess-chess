export function createCardResult(moves, starTargets) {
  const secretPurple = moves < starTargets.three;
  let stars = 0;

  if (moves <= starTargets.three || secretPurple) {
    stars = 3;
  } else if (moves <= starTargets.two) {
    stars = 2;
  } else if (moves <= starTargets.one) {
    stars = 1;
  }

  return {
    moves,
    stars,
    secretPurple
  };
}

export function calculateEfficiency(moves, objective) {
  if (objective <= 0) {
    return 1;
  }

  return objective / Math.max(moves, objective);
}
