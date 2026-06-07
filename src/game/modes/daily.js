import { createRandomDeal, createRandomTargetDeal } from "../random.js";
import { createRun, recordRunCardCompletion } from "../run.js";

export const DAILY_MODE_ID = "daily";
export const DAILY_CHALLENGE_TYPE = "daily";
export const WEEKLY_CHALLENGE_TYPE = "weekly";
export const DAILY_ARCHIVE_YEAR = new Date().getFullYear();

const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre"
];

export const DAILY_CHALLENGES = createDailyChallenges(DAILY_ARCHIVE_YEAR);
export const WEEKLY_CHALLENGES = createWeeklyChallenges(DAILY_ARCHIVE_YEAR);

export function getDefaultDailyId(now = new Date()) {
  const todayId = toISODate(now);
  const matchingChallenge = DAILY_CHALLENGES.find((challenge) => challenge.id === todayId);

  return matchingChallenge?.id ?? DAILY_CHALLENGES.at(-1)?.id ?? DAILY_CHALLENGES[0].id;
}

export function getDefaultWeeklyId(now = new Date()) {
  return getWeeklyChallengeForDate(now)?.id ?? WEEKLY_CHALLENGES[0].id;
}

export function getDailyChallenge(dailyId = getDefaultDailyId()) {
  return (
    DAILY_CHALLENGES.find((challenge) => challenge.id === dailyId) ??
    getDailyChallenge(getDefaultDailyId())
  );
}

export function getWeeklyChallenge(weeklyId = getDefaultWeeklyId()) {
  return (
    WEEKLY_CHALLENGES.find((challenge) => challenge.id === weeklyId) ??
    getWeeklyChallenge(getDefaultWeeklyId())
  );
}

export function getWeeklyChallengeForDate(now = new Date()) {
  const todayId = toISODate(now);

  return (
    WEEKLY_CHALLENGES.find((challenge) =>
      challenge.startDate <= todayId && todayId <= challenge.endDate
    ) ?? WEEKLY_CHALLENGES[0]
  );
}

export function getDailyChallengesForMonth(monthKey = getDailyMonthKey(getDefaultDailyId())) {
  return DAILY_CHALLENGES.filter((challenge) => challenge.monthKey === monthKey);
}

export function getDailyMonths(now = new Date()) {
  const currentMonthKey = getDailyMonthKey(getDefaultDailyId(now));
  const months = new Set();

  for (const challenge of DAILY_CHALLENGES) {
    months.add(challenge.monthKey);

    if (challenge.monthKey === currentMonthKey) {
      break;
    }
  }

  return [...months].map((monthKey) => {
    const [year, month] = monthKey.split("-").map(Number);
    return {
      id: monthKey,
      label: `${MONTH_NAMES[month - 1]} ${year}`,
      shortLabel: `${MONTH_NAMES[month - 1].slice(0, 3)} ${year}`
    };
  });
}

export function getDailyMonthKey(dailyId = getDefaultDailyId()) {
  return String(dailyId).slice(0, 7);
}

export function getPreviousDailyMonthKey(monthKey, now = new Date()) {
  const months = getDailyMonths(now);
  const index = months.findIndex((month) => month.id === monthKey);

  return index > 0 ? months[index - 1].id : monthKey;
}

export function getNextDailyMonthKey(monthKey, now = new Date()) {
  const months = getDailyMonths(now);
  const index = months.findIndex((month) => month.id === monthKey);

  return index >= 0 && index < months.length - 1 ? months[index + 1].id : monthKey;
}

export function isDailyChallengeAvailable(dailyId, now = new Date()) {
  const challenge = DAILY_CHALLENGES.find((daily) => daily.id === dailyId);

  return Boolean(challenge && challenge.id <= getDefaultDailyId(now));
}

export function isWeeklyChallengeAvailable(weeklyId, now = new Date()) {
  const challenge = WEEKLY_CHALLENGES.find((weekly) => weekly.id === weeklyId);

  return Boolean(challenge && challenge.startDate <= getDefaultDailyId(now));
}

export function normalizeDailyOptions(options = {}, now = new Date()) {
  const challengeType =
    options.challengeType === WEEKLY_CHALLENGE_TYPE
      ? WEEKLY_CHALLENGE_TYPE
      : DAILY_CHALLENGE_TYPE;

  const dailyId = isDailyChallengeAvailable(options.dailyId, now)
    ? getDailyChallenge(options.dailyId).id
    : getDefaultDailyId(now);
  const weeklyId = isWeeklyChallengeAvailable(options.weeklyId, now)
    ? getWeeklyChallenge(options.weeklyId).id
    : getDefaultWeeklyId(now);

  return {
    challengeType,
    dailyId,
    dailyMonth: normalizeDailyMonthKey(options.dailyMonth ?? getDailyMonthKey(dailyId), now),
    weeklyId
  };
}

export function getSelectedChallengeFromOptions(modeOptions = {}) {
  const options = normalizeDailyOptions(modeOptions);

  return options.challengeType === WEEKLY_CHALLENGE_TYPE
    ? getWeeklyChallenge(options.weeklyId)
    : getDailyChallenge(options.dailyId);
}

export const dailyMode = {
  id: DAILY_MODE_ID,
  label: "Daily",

  resolveOptions(options = {}) {
    return normalizeDailyOptions(options);
  },

  resolveSeed(modeOptions = {}) {
    return getSelectedChallengeFromOptions(modeOptions).seed;
  },

  createInitialDeal(rng = Math.random) {
    return createRandomDeal(rng);
  },

  createNextDeal(board, rng = Math.random) {
    return createRandomTargetDeal(board, rng);
  },

  createRun({ board, seed, startedAt, modeOptions } = {}) {
    const options = normalizeDailyOptions(modeOptions);
    const challenge = getSelectedChallengeFromOptions(options);

    return {
      ...createRun({
        modeId: DAILY_MODE_ID,
        initialBoard: board,
        seed,
        startedAt
      }),
      challengeId: challenge.id,
      challengeType: challenge.type,
      challengeLabel: challenge.label,
      totalCards: challenge.totalCards,
      modeOptions: options
    };
  },

  recordCardCompletion(run, completedCard) {
    return recordRunCardCompletion(run, completedCard);
  },

  shouldFinishAfterCompletion(_state, _completedCard, run) {
    return (run.completedCards ?? 0) >= (run.totalCards ?? 1);
  }
};

function normalizeDailyMonthKey(monthKey, now = new Date()) {
  const months = getDailyMonths(now);

  return months.some((month) => month.id === monthKey)
    ? monthKey
    : getDailyMonthKey(getDefaultDailyId(now));
}

function createDailyChallenges(year) {
  const challenges = [];
  const date = new Date(year, 0, 1);

  while (date.getFullYear() === year) {
    const id = toISODate(date);
    const month = date.getMonth() + 1;
    const day = date.getDate();

    challenges.push({
      id,
      type: DAILY_CHALLENGE_TYPE,
      day,
      month,
      monthKey: `${year}-${String(month).padStart(2, "0")}`,
      label: `${day} ${MONTH_NAMES[month - 1].slice(0, 3)}`,
      title: `Daily ${day} de ${MONTH_NAMES[month - 1]}`,
      seed: `CC-DAILY-${id}`,
      totalCards: 1
    });

    date.setDate(date.getDate() + 1);
  }

  return challenges;
}

function createWeeklyChallenges(year) {
  const challenges = [];
  const date = new Date(year, 0, 1);
  let week = 1;

  while (date.getFullYear() === year) {
    const start = new Date(date);
    const end = new Date(date);
    end.setDate(end.getDate() + 6);

    if (end.getFullYear() !== year) {
      end.setFullYear(year, 11, 31);
    }

    const paddedWeek = String(week).padStart(2, "0");
    const id = `${year}-W${paddedWeek}`;
    const startDate = toISODate(start);
    const endDate = toISODate(end);

    challenges.push({
      id,
      type: WEEKLY_CHALLENGE_TYPE,
      week,
      label: `Semana ${week}`,
      title: `Weekly ${week}`,
      rangeLabel: `${formatShortDate(start)} - ${formatShortDate(end)}`,
      startDate,
      endDate,
      seed: `CC-WEEKLY-${id}`,
      totalCards: 5
    });

    date.setDate(date.getDate() + 7);
    week += 1;
  }

  return challenges;
}

function formatShortDate(date) {
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()].slice(0, 3)}`;
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
