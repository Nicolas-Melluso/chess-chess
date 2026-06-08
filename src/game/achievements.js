import {
  getDailyCompletedCount,
  getDailyStreakStats,
  getDailyTotalStars,
  getInfiniteSummary,
  getTimeAttackRecords,
  getTowerTotalStars,
  getWeeklyCompletedCount,
  getWeeklyTotalStars
} from "./progress.js";
import { getTowerMaxStars } from "./modes/tower.js";

export const ACHIEVEMENTS = [
  {
    id: "first_infinite_run",
    title: "Primer loop",
    description: "Finaliza una run infinita.",
    category: "Infinito",
    icon: "infinite",
    goal: 1,
    getValue: (progress) => getInfiniteSummary(progress).runsCompleted
  },
  {
    id: "infinite_ten_cards",
    title: "Mazo vivo",
    description: "Resuelve 10 cartas en modo infinito.",
    category: "Infinito",
    icon: "new",
    goal: 10,
    getValue: (progress) => getInfiniteSummary(progress).totalCards
  },
  {
    id: "perfect_streak_three",
    title: "Tres perfectas",
    description: "Consigue una racha de 3 cartas perfectas.",
    category: "Precision",
    icon: "trophy",
    goal: 3,
    getValue: (progress) => getBestPerfectStreak(progress)
  },
  {
    id: "time_attack_first",
    title: "Contra el reloj",
    description: "Cierra una run contra reloj.",
    category: "Contra reloj",
    icon: "clock",
    goal: 1,
    getValue: (progress) => getTimeAttackRecords(progress).runsCompleted
  },
  {
    id: "time_attack_five_cards",
    title: "Pulso rapido",
    description: "Resuelve 5 cartas en una run contra reloj.",
    category: "Contra reloj",
    icon: "finish",
    goal: 5,
    getValue: (progress) => getBestTimeAttackCards(progress)
  },
  {
    id: "first_daily",
    title: "Habito diario",
    description: "Completa tu primer Daily.",
    category: "Daily",
    icon: "calendar",
    goal: 1,
    getValue: (progress) => getDailyCompletedCount(progress)
  },
  {
    id: "daily_streak_three",
    title: "Racha encendida",
    description: "Mantiene una racha diaria de 3 dias.",
    category: "Daily",
    icon: "calendar",
    goal: 3,
    getValue: (progress) => getDailyStreakStats(progress).best
  },
  {
    id: "weekly_first",
    title: "Semana completa",
    description: "Completa tu primer Weekly.",
    category: "Daily",
    icon: "trophy",
    goal: 1,
    getValue: (progress) => getWeeklyCompletedCount(progress)
  },
  {
    id: "tower_first",
    title: "Primer piso",
    description: "Supera el primer nivel de Torre.",
    category: "Torre",
    icon: "map",
    goal: 1,
    getValue: (progress) => getTowerCompletedCount(progress)
  },
  {
    id: "tower_nine_stars",
    title: "Subida firme",
    description: "Junta 9 estrellas en Torre.",
    category: "Torre",
    icon: "trophy",
    goal: 9,
    getValue: (progress) => getTowerTotalStars(progress)
  },
  {
    id: "tower_crown",
    title: "Cumbre dorada",
    description: "Consigue todas las estrellas de Torre.",
    category: "Torre",
    icon: "finish",
    getGoal: () => getTowerMaxStars(),
    getValue: (progress) => getTowerTotalStars(progress)
  },
  {
    id: "daily_star_bank",
    title: "Archivo brillante",
    description: "Acumula 30 estrellas entre Daily y Weekly.",
    category: "Daily",
    icon: "calendar",
    goal: 30,
    getValue: (progress) => getDailyTotalStars(progress) + getWeeklyTotalStars(progress)
  }
];

export function getAchievementStates(progress = null) {
  return ACHIEVEMENTS.map((achievement) => {
    const value = Math.max(0, Number(achievement.getValue(progress) ?? 0));
    const goal = Math.max(1, Number(achievement.getGoal?.(progress) ?? achievement.goal ?? 1));
    const unlocked = value >= goal;

    return {
      ...achievement,
      value,
      goal,
      percent: Math.min(100, Math.round((value / goal) * 100)),
      unlocked
    };
  });
}

export function getAchievementStats(progress = null) {
  const states = getAchievementStates(progress);
  const unlocked = states.filter((achievement) => achievement.unlocked).length;

  return {
    total: states.length,
    unlocked,
    locked: states.length - unlocked,
    percent: states.length > 0 ? Math.round((unlocked / states.length) * 100) : 0
  };
}

export function isAchievementUnlocked(progress, achievementId) {
  return Boolean(getAchievementStates(progress).find((achievement) =>
    achievement.id === achievementId && achievement.unlocked
  ));
}

function getTowerCompletedCount(progress) {
  return Object.keys(progress?.tower?.levels ?? {}).length;
}

function getBestPerfectStreak(progress) {
  const infiniteBest = getInfiniteSummary(progress).bestRun?.bestPerfectStreak ?? 0;
  const timeAttackRecords = getTimeAttackRecords(progress);
  const bestTimeAttack = Object.values(timeAttackRecords.durations ?? {}).reduce(
    (best, record) => Math.max(best, record?.bestRun?.bestPerfectStreak ?? 0),
    0
  );

  return Math.max(infiniteBest, bestTimeAttack);
}

function getBestTimeAttackCards(progress) {
  const records = getTimeAttackRecords(progress);

  return Object.values(records.durations ?? {}).reduce(
    (best, record) => Math.max(best, record?.bestRun?.cards ?? 0),
    0
  );
}
