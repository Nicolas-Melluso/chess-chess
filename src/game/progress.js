import { MODE_IDS } from "./modes/registry.js";
import {
  DAILY_CHALLENGE_TYPE,
  DAILY_CHALLENGES,
  WEEKLY_CHALLENGE_TYPE,
  WEEKLY_CHALLENGES,
  getDefaultDailyId,
  getDefaultWeeklyId,
  isDailyChallengeAvailable,
  isWeeklyChallengeAvailable
} from "./modes/daily.js";
import { TOWER_LEVELS } from "./modes/tower.js";

export const PROGRESS_STORAGE_KEY = "chess-chess-progress-v1";

export function createEmptyProgress() {
  return {
    version: 1,
    infinite: {
      bestRun: null,
      lastRun: null,
      runsCompleted: 0,
      totalCards: 0,
      totalStars: 0
    },
    timeAttack: {
      durations: {},
      lastRun: null,
      runsCompleted: 0,
      totalCards: 0,
      totalStars: 0
    },
    daily: {
      challenges: {},
      weekly: {}
    },
    tower: {
      levels: {}
    }
  };
}

export function loadProgress(storage = getBrowserStorage()) {
  if (!storage) {
    return createEmptyProgress();
  }

  try {
    const storedProgress = storage.getItem(PROGRESS_STORAGE_KEY);

    if (!storedProgress) {
      return createEmptyProgress();
    }

    return normalizeProgress(JSON.parse(storedProgress));
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress, storage = getBrowserStorage()) {
  const normalizedProgress = normalizeProgress(progress);

  if (!storage) {
    return normalizedProgress;
  }

  try {
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(normalizedProgress));
  } catch {
    return normalizedProgress;
  }

  return normalizedProgress;
}

export function recordInfiniteRunResult(progress, run, finishedAt = Date.now()) {
  const normalizedProgress = normalizeProgress(progress);

  if (run?.modeId !== MODE_IDS.INFINITE) {
    return normalizedProgress;
  }

  const nextResult = normalizeInfiniteResult({
    seed: run.seed,
    cards: run.completedCards,
    stars: run.totalStars,
    moves: run.totalMoves,
    resets: run.totalResets,
    perfectCards: run.perfectCards,
    bestPerfectStreak: run.bestPerfectStreak,
    averageEfficiency: run.averageEfficiency,
    elapsedMs: Math.max(0, finishedAt - (run.startedAt ?? finishedAt)),
    completedAt: finishedAt
  });

  if (nextResult.cards <= 0 && nextResult.moves <= 0 && nextResult.resets <= 0) {
    return normalizedProgress;
  }

  const previousBest = normalizedProgress.infinite.bestRun;
  const bestRun = previousBest && !isInfiniteRunBetter(nextResult, previousBest)
    ? previousBest
    : nextResult;

  return {
    ...normalizedProgress,
    infinite: {
      ...normalizedProgress.infinite,
      bestRun,
      lastRun: nextResult,
      runsCompleted: normalizedProgress.infinite.runsCompleted + 1,
      totalCards: normalizedProgress.infinite.totalCards + nextResult.cards,
      totalStars: normalizedProgress.infinite.totalStars + nextResult.stars
    }
  };
}

export function recordTimeAttackRunResult(progress, run, finishedAt = Date.now()) {
  const normalizedProgress = normalizeProgress(progress);

  if (run?.modeId !== MODE_IDS.TIME_ATTACK) {
    return normalizedProgress;
  }

  const nextResult = normalizeTimeAttackResult({
    durationSeconds: run.durationSeconds,
    seed: run.seed,
    cards: run.completedCards,
    stars: run.totalStars,
    moves: run.totalMoves,
    resets: run.totalResets,
    perfectCards: run.perfectCards,
    bestPerfectStreak: run.bestPerfectStreak,
    averageEfficiency: run.averageEfficiency,
    elapsedMs: Math.max(0, finishedAt - (run.startedAt ?? finishedAt)),
    completedAt: finishedAt
  });
  const durationKey = String(nextResult.durationSeconds);
  const previousBest = normalizedProgress.timeAttack.durations[durationKey]?.bestRun ?? null;
  const bestRun = previousBest && !isTimeAttackRunBetter(nextResult, previousBest)
    ? previousBest
    : nextResult;

  return {
    ...normalizedProgress,
    timeAttack: {
      ...normalizedProgress.timeAttack,
      durations: {
        ...normalizedProgress.timeAttack.durations,
        [durationKey]: {
          bestRun,
          lastRun: nextResult,
          runsCompleted: (normalizedProgress.timeAttack.durations[durationKey]?.runsCompleted ?? 0) + 1
        }
      },
      lastRun: nextResult,
      runsCompleted: normalizedProgress.timeAttack.runsCompleted + 1,
      totalCards: normalizedProgress.timeAttack.totalCards + nextResult.cards,
      totalStars: normalizedProgress.timeAttack.totalStars + nextResult.stars
    }
  };
}

export function recordTowerLevelResult(progress, completedCard, completedAt = Date.now()) {
  const normalizedProgress = normalizeProgress(progress);

  if (completedCard?.modeId !== MODE_IDS.TOWER) {
    return normalizedProgress;
  }

  const levelId = completedCard.modeOptions?.levelId;

  if (!levelId) {
    return normalizedProgress;
  }

  const previousResult = getTowerLevelResult(normalizedProgress, levelId);
  const nextResult = normalizeTowerResult({
    levelId,
    stars: completedCard.stars,
    moves: completedCard.moves,
    resets: completedCard.resets ?? 0,
    secretPurple: Boolean(completedCard.secretPurple),
    completedAt
  });

  if (previousResult && !isTowerResultBetter(nextResult, previousResult)) {
    return normalizedProgress;
  }

  return {
    ...normalizedProgress,
    tower: {
      ...normalizedProgress.tower,
      levels: {
        ...normalizedProgress.tower.levels,
        [levelId]: nextResult
      }
    }
  };
}

export function recordDailyChallengeResult(
  progress,
  completedCard,
  completedAt = Date.now(),
  startedAt = completedAt,
  run = null
) {
  const normalizedProgress = normalizeProgress(progress);

  if (completedCard?.modeId !== MODE_IDS.DAILY) {
    return normalizedProgress;
  }

  const challengeType = completedCard.modeOptions?.challengeType ?? DAILY_CHALLENGE_TYPE;

  if (challengeType === WEEKLY_CHALLENGE_TYPE) {
    return recordWeeklyChallengeResult(
      normalizedProgress,
      completedCard,
      completedAt,
      startedAt,
      run
    );
  }

  const dailyId = completedCard.modeOptions?.dailyId;

  if (!dailyId) {
    return normalizedProgress;
  }

  const previousResult = getDailyChallengeResult(normalizedProgress, dailyId);
  const nextResult = normalizeDailyResult({
    dailyId,
    stars: completedCard.stars,
    moves: completedCard.moves,
    resets: completedCard.resets ?? 0,
    secretPurple: Boolean(completedCard.secretPurple),
    elapsedMs: Math.max(0, completedAt - startedAt),
    completedAt
  });

  if (previousResult && !isDailyResultBetter(nextResult, previousResult)) {
    return normalizedProgress;
  }

  return {
    ...normalizedProgress,
    daily: {
      ...normalizedProgress.daily,
      challenges: {
        ...normalizedProgress.daily.challenges,
        [dailyId]: nextResult
      }
    }
  };
}

export function getDailyChallengeResult(progress, dailyId) {
  const result = progress?.daily?.challenges?.[dailyId] ?? null;
  return result ? normalizeDailyResult(result) : null;
}

export function getInfiniteSummary(progress) {
  return normalizeInfiniteProgress(progress?.infinite);
}

export function getTimeAttackRecords(progress) {
  return normalizeTimeAttackProgress(progress?.timeAttack);
}

export function getDailyCompletedCount(progress) {
  return Object.keys(progress?.daily?.challenges ?? {}).length;
}

export function getDailyTotalStars(progress) {
  return Object.values(progress?.daily?.challenges ?? {}).reduce(
    (total, challenge) => total + clampStars(challenge?.stars),
    0
  );
}

export function getNextDailyChallengeToPlay(progress, now = new Date()) {
  return (
    DAILY_CHALLENGES.find((challenge) =>
      isDailyChallengeAvailable(challenge.id, now) &&
      !getDailyChallengeResult(progress, challenge.id)
    ) ??
    DAILY_CHALLENGES.find((challenge) => challenge.id === getDefaultDailyId(now)) ??
    DAILY_CHALLENGES[0]
  );
}

export function getWeeklyChallengeResult(progress, weeklyId) {
  const result = progress?.daily?.weekly?.[weeklyId] ?? null;
  return result ? normalizeWeeklyResult(result) : null;
}

export function getWeeklyCompletedCount(progress) {
  return Object.keys(progress?.daily?.weekly ?? {}).length;
}

export function getWeeklyTotalStars(progress) {
  return Object.values(progress?.daily?.weekly ?? {}).reduce(
    (total, challenge) => total + Math.max(0, Number(challenge?.stars ?? 0)),
    0
  );
}

export function getNextWeeklyChallengeToPlay(progress, now = new Date()) {
  const availableWeekly = WEEKLY_CHALLENGES.filter((challenge) =>
    isWeeklyChallengeAvailable(challenge.id, now)
  );

  return (
    availableWeekly.find((challenge) => !getWeeklyChallengeResult(progress, challenge.id)) ??
    availableWeekly.find((challenge) => challenge.id === getDefaultWeeklyId(now)) ??
    availableWeekly.at(-1) ??
    WEEKLY_CHALLENGES[0]
  );
}

export function getDailyStreakStats(progress, now = new Date()) {
  const todayId = getDefaultDailyId(now);
  const yesterdayId = shiftISODate(todayId, -1);
  const completedIds = new Set(Object.keys(progress?.daily?.challenges ?? {}));
  const completedToday = completedIds.has(todayId);
  const current = countBackwardsStreak(completedIds, completedToday ? todayId : yesterdayId);
  let running = 0;
  let best = 0;

  for (const challenge of DAILY_CHALLENGES) {
    if (!isDailyChallengeAvailable(challenge.id, now)) {
      break;
    }

    if (completedIds.has(challenge.id)) {
      running += 1;
      best = Math.max(best, running);
    } else {
      running = 0;
    }
  }

  return {
    current,
    best,
    completedToday,
    dueToday: !completedToday,
    totalCompleted: completedIds.size,
    totalStars: getDailyTotalStars(progress)
  };
}

export function getTowerLevelResult(progress, levelId) {
  const result = progress?.tower?.levels?.[levelId] ?? null;
  return result ? normalizeTowerResult(result) : null;
}

export function getTowerTotalStars(progress) {
  return Object.values(progress?.tower?.levels ?? {}).reduce(
    (total, level) => total + clampStars(level?.stars),
    0
  );
}

export function isTowerLevelUnlocked(progress, levelId) {
  const levelIndex = getTowerLevelIndex(levelId);

  if (levelIndex < 0) {
    return false;
  }

  if (levelIndex === 0) {
    return true;
  }

  if (getTowerLevelResult(progress, levelId)) {
    return true;
  }

  return Boolean(getTowerLevelResult(progress, TOWER_LEVELS[levelIndex - 1].id));
}

export function resolveTowerLevelId(progress, requestedLevelId) {
  const requestedLevel = TOWER_LEVELS.find((level) => level.id === requestedLevelId);

  if (requestedLevel && isTowerLevelUnlocked(progress, requestedLevel.id)) {
    return requestedLevel.id;
  }

  return getNextTowerLevelToPlay(progress);
}

export function getNextTowerLevelId(levelId) {
  const levelIndex = getTowerLevelIndex(levelId);

  if (levelIndex < 0) {
    return null;
  }

  const nextLevel = TOWER_LEVELS[levelIndex + 1];

  return nextLevel?.id ?? null;
}

export function getNextTowerLevelToPlay(progress) {
  let latestUnlockedLevelId = TOWER_LEVELS[0].id;

  for (const level of TOWER_LEVELS) {
    if (!isTowerLevelUnlocked(progress, level.id)) {
      return latestUnlockedLevelId;
    }

    latestUnlockedLevelId = level.id;

    if (!getTowerLevelResult(progress, level.id)) {
      return level.id;
    }
  }

  return latestUnlockedLevelId;
}

export function normalizeProgress(progress) {
  const emptyProgress = createEmptyProgress();
  const infiniteProgress = normalizeInfiniteProgress(progress?.infinite);
  const timeAttackProgress = normalizeTimeAttackProgress(progress?.timeAttack);
  const dailyChallenges = progress?.daily?.challenges ?? {};
  const weeklyChallenges = progress?.daily?.weekly ?? {};
  const levels = progress?.tower?.levels ?? {};

  return {
    ...emptyProgress,
    ...progress,
    version: 1,
    infinite: infiniteProgress,
    timeAttack: timeAttackProgress,
    daily: {
      ...emptyProgress.daily,
      ...(progress?.daily ?? {}),
      challenges: Object.fromEntries(
        Object.entries(dailyChallenges).map(([dailyId, result]) => [
          dailyId,
          normalizeDailyResult({
            ...result,
            dailyId: result?.dailyId ?? dailyId
          })
        ])
      ),
      weekly: Object.fromEntries(
        Object.entries(weeklyChallenges).map(([weeklyId, result]) => [
          weeklyId,
          normalizeWeeklyResult({
            ...result,
            weeklyId: result?.weeklyId ?? weeklyId
          })
        ])
      )
    },
    tower: {
      ...emptyProgress.tower,
      ...(progress?.tower ?? {}),
      levels: Object.fromEntries(
        Object.entries(levels).map(([levelId, result]) => [
          levelId,
          normalizeTowerResult({
            ...result,
            levelId: result?.levelId ?? levelId
          })
        ])
      )
    }
  };
}

function normalizeInfiniteProgress(progress) {
  return {
    bestRun: progress?.bestRun ? normalizeInfiniteResult(progress.bestRun) : null,
    lastRun: progress?.lastRun ? normalizeInfiniteResult(progress.lastRun) : null,
    runsCompleted: Math.max(0, Number(progress?.runsCompleted ?? 0)),
    totalCards: Math.max(0, Number(progress?.totalCards ?? 0)),
    totalStars: Math.max(0, Number(progress?.totalStars ?? 0))
  };
}

function normalizeTimeAttackProgress(progress) {
  const durations = progress?.durations ?? {};

  return {
    durations: Object.fromEntries(
      Object.entries(durations).map(([durationSeconds, record]) => [
        String(durationSeconds),
        {
          bestRun: record?.bestRun
            ? normalizeTimeAttackResult({
                ...record.bestRun,
                durationSeconds: record.bestRun?.durationSeconds ?? durationSeconds
              })
            : null,
          lastRun: record?.lastRun
            ? normalizeTimeAttackResult({
                ...record.lastRun,
                durationSeconds: record.lastRun?.durationSeconds ?? durationSeconds
              })
            : null,
          runsCompleted: Math.max(0, Number(record?.runsCompleted ?? 0))
        }
      ])
    ),
    lastRun: progress?.lastRun ? normalizeTimeAttackResult(progress.lastRun) : null,
    runsCompleted: Math.max(0, Number(progress?.runsCompleted ?? 0)),
    totalCards: Math.max(0, Number(progress?.totalCards ?? 0)),
    totalStars: Math.max(0, Number(progress?.totalStars ?? 0))
  };
}

function normalizeInfiniteResult(result) {
  return {
    seed: String(result?.seed ?? ""),
    cards: Math.max(0, Number(result?.cards ?? 0)),
    stars: Math.max(0, Number(result?.stars ?? 0)),
    moves: Math.max(0, Number(result?.moves ?? 0)),
    resets: Math.max(0, Number(result?.resets ?? 0)),
    perfectCards: Math.max(0, Number(result?.perfectCards ?? 0)),
    bestPerfectStreak: Math.max(0, Number(result?.bestPerfectStreak ?? 0)),
    averageEfficiency: Math.max(0, Number(result?.averageEfficiency ?? 1)),
    elapsedMs: Math.max(0, Number(result?.elapsedMs ?? 0)),
    completedAt: Number(result?.completedAt ?? Date.now())
  };
}

function normalizeTimeAttackResult(result) {
  return {
    durationSeconds: Math.max(1, Number(result?.durationSeconds ?? 0)),
    seed: String(result?.seed ?? ""),
    cards: Math.max(0, Number(result?.cards ?? 0)),
    stars: Math.max(0, Number(result?.stars ?? 0)),
    moves: Math.max(0, Number(result?.moves ?? 0)),
    resets: Math.max(0, Number(result?.resets ?? 0)),
    perfectCards: Math.max(0, Number(result?.perfectCards ?? 0)),
    bestPerfectStreak: Math.max(0, Number(result?.bestPerfectStreak ?? 0)),
    averageEfficiency: Math.max(0, Number(result?.averageEfficiency ?? 1)),
    elapsedMs: Math.max(0, Number(result?.elapsedMs ?? 0)),
    completedAt: Number(result?.completedAt ?? Date.now())
  };
}

function normalizeDailyResult(result) {
  return {
    dailyId: String(result?.dailyId ?? ""),
    stars: clampStars(result?.stars),
    moves: Math.max(0, Number(result?.moves ?? 0)),
    resets: Math.max(0, Number(result?.resets ?? 0)),
    secretPurple: Boolean(result?.secretPurple),
    elapsedMs: Math.max(0, Number(result?.elapsedMs ?? 0)),
    completedAt: Number(result?.completedAt ?? Date.now())
  };
}

function normalizeWeeklyResult(result) {
  return {
    weeklyId: String(result?.weeklyId ?? ""),
    stars: Math.max(0, Number(result?.stars ?? 0)),
    cards: Math.max(0, Number(result?.cards ?? 0)),
    moves: Math.max(0, Number(result?.moves ?? 0)),
    resets: Math.max(0, Number(result?.resets ?? 0)),
    perfectCards: Math.max(0, Number(result?.perfectCards ?? 0)),
    bestPerfectStreak: Math.max(0, Number(result?.bestPerfectStreak ?? 0)),
    elapsedMs: Math.max(0, Number(result?.elapsedMs ?? 0)),
    completedAt: Number(result?.completedAt ?? Date.now())
  };
}

function normalizeTowerResult(result) {
  return {
    levelId: String(result?.levelId ?? ""),
    stars: clampStars(result?.stars),
    moves: Math.max(0, Number(result?.moves ?? 0)),
    resets: Math.max(0, Number(result?.resets ?? 0)),
    secretPurple: Boolean(result?.secretPurple),
    completedAt: Number(result?.completedAt ?? Date.now())
  };
}

function isDailyResultBetter(nextResult, previousResult) {
  if (nextResult.stars !== previousResult.stars) {
    return nextResult.stars > previousResult.stars;
  }

  if (nextResult.secretPurple !== previousResult.secretPurple) {
    return nextResult.secretPurple;
  }

  if (nextResult.moves !== previousResult.moves) {
    return nextResult.moves < previousResult.moves;
  }

  if (nextResult.resets !== previousResult.resets) {
    return nextResult.resets < previousResult.resets;
  }

  return nextResult.elapsedMs < previousResult.elapsedMs;
}

function isInfiniteRunBetter(nextResult, previousResult) {
  if (nextResult.cards !== previousResult.cards) {
    return nextResult.cards > previousResult.cards;
  }

  if (nextResult.stars !== previousResult.stars) {
    return nextResult.stars > previousResult.stars;
  }

  if (nextResult.bestPerfectStreak !== previousResult.bestPerfectStreak) {
    return nextResult.bestPerfectStreak > previousResult.bestPerfectStreak;
  }

  if (nextResult.averageEfficiency !== previousResult.averageEfficiency) {
    return nextResult.averageEfficiency > previousResult.averageEfficiency;
  }

  if (nextResult.resets !== previousResult.resets) {
    return nextResult.resets < previousResult.resets;
  }

  return nextResult.moves < previousResult.moves;
}

function isTimeAttackRunBetter(nextResult, previousResult) {
  if (nextResult.cards !== previousResult.cards) {
    return nextResult.cards > previousResult.cards;
  }

  if (nextResult.stars !== previousResult.stars) {
    return nextResult.stars > previousResult.stars;
  }

  if (nextResult.bestPerfectStreak !== previousResult.bestPerfectStreak) {
    return nextResult.bestPerfectStreak > previousResult.bestPerfectStreak;
  }

  if (nextResult.averageEfficiency !== previousResult.averageEfficiency) {
    return nextResult.averageEfficiency > previousResult.averageEfficiency;
  }

  if (nextResult.resets !== previousResult.resets) {
    return nextResult.resets < previousResult.resets;
  }

  return nextResult.moves < previousResult.moves;
}

function isTowerResultBetter(nextResult, previousResult) {
  if (nextResult.stars !== previousResult.stars) {
    return nextResult.stars > previousResult.stars;
  }

  if (nextResult.secretPurple !== previousResult.secretPurple) {
    return nextResult.secretPurple;
  }

  if (nextResult.moves !== previousResult.moves) {
    return nextResult.moves < previousResult.moves;
  }

  return nextResult.resets < previousResult.resets;
}

function recordWeeklyChallengeResult(
  progress,
  completedCard,
  completedAt = Date.now(),
  startedAt = completedAt,
  run = null
) {
  const weeklyId = completedCard.modeOptions?.weeklyId;

  if (!weeklyId) {
    return progress;
  }

  const previousResult = getWeeklyChallengeResult(progress, weeklyId);
  const nextResult = normalizeWeeklyResult({
    weeklyId,
    stars: run?.totalStars ?? completedCard.stars,
    cards: run?.completedCards ?? completedCard.completedCards ?? 1,
    moves: run?.totalMoves ?? completedCard.moves,
    resets: run?.totalResets ?? completedCard.resets ?? 0,
    perfectCards: run?.perfectCards ?? Number(completedCard.stars === 3),
    bestPerfectStreak: run?.bestPerfectStreak ?? Number(completedCard.stars === 3),
    elapsedMs: Math.max(0, completedAt - startedAt),
    completedAt
  });

  if (previousResult && !isWeeklyResultBetter(nextResult, previousResult)) {
    return progress;
  }

  return {
    ...progress,
    daily: {
      ...progress.daily,
      weekly: {
        ...progress.daily.weekly,
        [weeklyId]: nextResult
      }
    }
  };
}

function isWeeklyResultBetter(nextResult, previousResult) {
  if (nextResult.stars !== previousResult.stars) {
    return nextResult.stars > previousResult.stars;
  }

  if (nextResult.cards !== previousResult.cards) {
    return nextResult.cards > previousResult.cards;
  }

  if (nextResult.moves !== previousResult.moves) {
    return nextResult.moves < previousResult.moves;
  }

  if (nextResult.resets !== previousResult.resets) {
    return nextResult.resets < previousResult.resets;
  }

  return nextResult.elapsedMs < previousResult.elapsedMs;
}

function getTowerLevelIndex(levelId) {
  return TOWER_LEVELS.findIndex((level) => level.id === levelId);
}

function clampStars(stars) {
  return Math.min(3, Math.max(0, Number(stars ?? 0)));
}

function countBackwardsStreak(completedIds, startId) {
  let streak = 0;
  let cursor = startId;

  while (completedIds.has(cursor)) {
    streak += 1;
    cursor = shiftISODate(cursor, -1);
  }

  return streak;
}

function shiftISODate(isoDate, days) {
  const date = isoToDate(isoDate);
  date.setDate(date.getDate() + days);

  return toISODate(date);
}

function isoToDate(isoDate) {
  const [year, month, day] = String(isoDate).split("-").map(Number);

  return new Date(year, month - 1, day);
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getBrowserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
