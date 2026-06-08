import assert from "node:assert/strict";
import { layoutsEqual, validateLayout } from "../src/game/board.js";
import { getLegalDestinations, movePiece } from "../src/game/moves.js";
import { createRandomDeal, createRandomLayout } from "../src/game/random.js";
import { findMinimumSolution } from "../src/game/solver.js";
import {
  advanceToNextCard,
  applyBoardMove,
  createCardResult,
  createGameState,
  finishRun,
  resetGame,
  retryCompletedCard,
  selectCell,
  transformTarget,
  undo
} from "../src/game/state.js";
import { getGameMode, listGameModes, MODE_IDS } from "../src/game/modes/registry.js";
import {
  DAILY_CHALLENGE_TYPE,
  DAILY_CHALLENGES,
  WEEKLY_CHALLENGE_TYPE,
  WEEKLY_CHALLENGES,
  getDailyChallenge,
  getDefaultDailyId,
  getWeeklyChallenge
} from "../src/game/modes/daily.js";
import { replayCard, validateCardReplay } from "../src/game/replay.js";
import { createGameSeed } from "../src/game/seededRandom.js";
import { TIME_ATTACK_DURATIONS } from "../src/game/modes/timeAttack.js";
import { TOWER_LEVELS, getTowerMaxStars } from "../src/game/modes/tower.js";
import { TUTORIAL_LESSONS } from "../src/game/modes/tutorial.js";
import {
  completeExplorationChest,
  createExplorationState,
  getChestAt,
  getExplorationStats,
  moveExplorer,
  startExplorationChestAttempt
} from "../src/game/exploration.js";
import { getAchievementStates, getAchievementStats } from "../src/game/achievements.js";
import { getCollectionStates, getCollectionStats } from "../src/game/collections.js";
import {
  PROGRESS_STORAGE_KEY,
  createEmptyProgress,
  getDailyChallengeResult,
  getDailyCompletedCount,
  getDailyStreakStats,
  getDailyTotalStars,
  getInfiniteSummary,
  getNextDailyChallengeToPlay,
  getNextTowerLevelId,
  getNextWeeklyChallengeToPlay,
  getTimeAttackRecords,
  getTowerLevelResult,
  getTowerTotalStars,
  getWeeklyChallengeResult,
  getWeeklyCompletedCount,
  getWeeklyTotalStars,
  isTowerLevelUnlocked,
  loadProgress,
  recordDailyChallengeResult,
  recordInfiniteRunResult,
  recordTimeAttackRunResult,
  recordTowerLevelResult,
  resolveTowerLevelId,
  saveProgress
} from "../src/game/progress.js";
import { HOME_VARIANTS, renderHome } from "../src/ui/home.js";
import { renderGame } from "../src/ui/render.js";
import { createSoundEngine, loadAudioSettings } from "../src/audio/sound.js";
import {
  IDENTITY_TRANSFORM,
  applyTransformAction,
  invertTransformLayout,
  listUsefulTransforms,
  transformCell,
  transformKey,
  transformLabel,
  transformLayout
} from "../src/game/transforms.js";

const sampleLayout = {
  rook: 0,
  bishop: 4,
  knight: 5,
  queen: 8,
  king: 6
};

const knightLayout = {
  rook: 1,
  bishop: 3,
  knight: 0,
  queen: 4,
  king: 8
};

const initialModeState = createGameState(() => 0.23, { startedAt: 1234 });
assert.equal(initialModeState.modeId, MODE_IDS.INFINITE);
assert.equal(initialModeState.modeLabel, "Infinito");
assert.equal(initialModeState.run.modeId, MODE_IDS.INFINITE);
assert.equal(initialModeState.run.startedAt, 1234);
assert.equal(initialModeState.run.completedCards, 0);
assert.equal(initialModeState.run.totalResets, 0);
assert.equal(getGameMode("missing-mode").id, MODE_IDS.INFINITE);
assert.equal(listGameModes().some((mode) => mode.id === MODE_IDS.INFINITE), true);
assert.equal(listGameModes().some((mode) => mode.id === MODE_IDS.TIME_ATTACK), true);
assert.equal(listGameModes().some((mode) => mode.id === MODE_IDS.DAILY), true);
assert.equal(listGameModes().some((mode) => mode.id === MODE_IDS.TOWER), true);
assert.equal(listGameModes().some((mode) => mode.id === MODE_IDS.TUTORIAL), true);
assert.equal(listGameModes().some((mode) => mode.id === MODE_IDS.EXPLORATION), true);
assert.equal(createGameSeed(() => 0).length, 9);
assert.match(createGameSeed(() => 0), /^CC-[A-Z2-9]{6}$/);

const seededStateA = createGameState({ seed: "daily-test-seed", startedAt: 10 });
const seededStateB = createGameState({ seed: "daily-test-seed", startedAt: 20 });
assert.equal(seededStateA.seed, "daily-test-seed");
assert.equal(seededStateA.run.seed, "daily-test-seed");
assert.deepEqual(seededStateA.board, seededStateB.board);
assert.deepEqual(seededStateA.target, seededStateB.target);
assert.deepEqual(seededStateA.starTargets, seededStateB.starTargets);
assert.equal(seededStateA.rngState, seededStateB.rngState);

const seededNextA = advanceToNextCard({
  ...seededStateA,
  target: seededStateA.board,
  solved: true,
  moves: 0,
  currentCardResult: createCardResult(0, seededStateA.starTargets)
});
const seededNextB = advanceToNextCard({
  ...seededStateB,
  target: seededStateB.board,
  solved: true,
  moves: 0,
  currentCardResult: createCardResult(0, seededStateB.starTargets)
});
assert.deepEqual(seededNextA.target, seededNextB.target);
assert.deepEqual(seededNextA.starTargets, seededNextB.starTargets);
assert.equal(seededNextA.rngState, seededNextB.rngState);

const timeAttackState = createGameState({
  modeId: MODE_IDS.TIME_ATTACK,
  modeOptions: {
    durationSeconds: TIME_ATTACK_DURATIONS[1].seconds
  },
  seed: "time-attack-seed",
  startedAt: 1000
});
assert.equal(timeAttackState.modeId, MODE_IDS.TIME_ATTACK);
assert.equal(timeAttackState.modeLabel, "Contra reloj");
assert.equal(timeAttackState.run.durationSeconds, 300);
assert.equal(timeAttackState.run.deadlineAt, 301000);
assert.equal(timeAttackState.run.status, "active");
assert.equal(timeAttackState.seed, "time-attack-seed");
assert.deepEqual(timeAttackState.modeOptions, {
  durationSeconds: 300
});
const finishedTimeAttack = finishRun(timeAttackState, "Tiempo terminado", 4000);
assert.equal(finishedTimeAttack.run.status, "finished");
assert.equal(finishedTimeAttack.run.finishedAt, 4000);
assert.equal(finishedTimeAttack.status, "Tiempo terminado");

const timeAttackRenderRoot = { innerHTML: "" };
renderGame(timeAttackRenderRoot, timeAttackState);
assert.match(timeAttackRenderRoot.innerHTML, /mode-info--time/);
assert.match(timeAttackRenderRoot.innerHTML, /data-time-panel/);
assert.match(timeAttackRenderRoot.innerHTML, /data-time-remaining/);
assert.match(timeAttackRenderRoot.innerHTML, /data-time-progress/);
assert.match(timeAttackRenderRoot.innerHTML, /Contra reloj/);

const finishedTimeAttackRenderRoot = { innerHTML: "" };
const finishedTimeAttackRecordRun = {
  ...finishedTimeAttack.run,
  completedCards: 2,
  totalStars: 6,
  totalMoves: 9,
  totalResets: 0,
  perfectCards: 2,
  bestPerfectStreak: 2,
  averageEfficiency: 0.92
};
renderGame(finishedTimeAttackRenderRoot, {
  ...finishedTimeAttack,
  run: finishedTimeAttackRecordRun
});
assert.match(finishedTimeAttackRenderRoot.innerHTML, /run-summary--time/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /Registro final/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /Tiempo terminado/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /2 cartas, 6 estrellas, 9 movs y 0 reinicios/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /run-summary__outcome/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /Resultado/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /Record/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /Siguiente/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /2 cartas \| 6 estrellas/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /Listo para guardar/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /Intentar de nuevo/);
assert.match(finishedTimeAttackRenderRoot.innerHTML, /data-menu-action="restart-time-attack"/);
const timeAttackProgress = recordTimeAttackRunResult(
  createEmptyProgress(),
  finishedTimeAttackRecordRun,
  4000
);
const timeAttackRecords = getTimeAttackRecords(timeAttackProgress);
assert.equal(timeAttackRecords.runsCompleted, 1);
assert.equal(timeAttackRecords.totalCards, 2);
assert.equal(timeAttackRecords.durations["300"].bestRun.cards, 2);
assert.equal(timeAttackRecords.durations["300"].bestRun.stars, 6);
assert.equal(timeAttackRecords.durations["300"].bestRun.bestPerfectStreak, 2);

let tutorialState = createGameState({
  modeId: MODE_IDS.TUTORIAL,
  startedAt: 1600
});
assert.equal(TUTORIAL_LESSONS.length, 5);
assert.equal(tutorialState.modeId, MODE_IDS.TUTORIAL);
assert.equal(tutorialState.modeLabel, "Tutorial");
assert.equal(tutorialState.seed, "CC-TUTORIAL");
assert.equal(tutorialState.run.totalCards, TUTORIAL_LESSONS.length);
assert.equal(tutorialState.currentCardNumber, 1);
assert.equal(tutorialState.starTargets.three, 1);
assert.equal(tutorialState.starTargets.two, 2);
assert.equal(tutorialState.starTargets.one, 3);
tutorialState = applyBoardMove(tutorialState, "rook", 1);
assert.equal(tutorialState.solved, true);
tutorialState = advanceToNextCard(tutorialState);
assert.equal(tutorialState.currentCardNumber, 2);
tutorialState = transformTarget(tutorialState, "rotateCW");
assert.equal(tutorialState.solved, true);
tutorialState = advanceToNextCard(tutorialState);
tutorialState = transformTarget(tutorialState, "flipH");
assert.equal(tutorialState.solved, true);
tutorialState = advanceToNextCard(tutorialState);
tutorialState = transformTarget(tutorialState, "flipV");
assert.equal(tutorialState.solved, false);
tutorialState = applyBoardMove(tutorialState, "queen", 7);
assert.equal(tutorialState.solved, true);
tutorialState = advanceToNextCard(tutorialState);
tutorialState = applyBoardMove(tutorialState, "knight", 0);
assert.equal(tutorialState.solved, true);
tutorialState = advanceToNextCard(tutorialState);
assert.equal(tutorialState.run.status, "finished");
assert.equal(tutorialState.completedCards, TUTORIAL_LESSONS.length);
assert.equal(tutorialState.completedHistory.length, TUTORIAL_LESSONS.length);

const dailyState = createGameState({
  modeId: MODE_IDS.DAILY,
  modeOptions: {
    challengeType: DAILY_CHALLENGE_TYPE,
    dailyId: "2026-06-04"
  },
  startedAt: 2000
});
assert.equal(DAILY_CHALLENGES.length, 365);
assert.equal(WEEKLY_CHALLENGES.length, 53);
assert.equal(getDailyChallenge("2026-06-04").seed, "CC-DAILY-2026-06-04");
assert.equal(dailyState.modeId, MODE_IDS.DAILY);
assert.equal(dailyState.modeLabel, "Daily");
assert.equal(dailyState.seed, "CC-DAILY-2026-06-04");
assert.equal(dailyState.run.challengeId, "2026-06-04");
assert.equal(dailyState.run.challengeType, DAILY_CHALLENGE_TYPE);
assert.equal(dailyState.run.totalCards, 1);
assert.equal(getDefaultDailyId(new Date(2026, 5, 7)), "2026-06-07");
const completedDailyState = advanceToNextCard({
  ...dailyState,
  target: dailyState.board,
  solved: true,
  moves: 0,
  currentCardResult: createCardResult(0, dailyState.starTargets)
});
assert.equal(completedDailyState.run.status, "finished");
assert.equal(completedDailyState.completedCards, 1);
assert.equal(completedDailyState.completedHistory.length, 1);
assert.equal(completedDailyState.completedHistory[0].modeId, MODE_IDS.DAILY);
assert.equal(completedDailyState.status, "Finalizada");
const dailyProgress = recordDailyChallengeResult(
  createEmptyProgress(),
  completedDailyState.completedHistory[0],
  5000,
  2000
);
const dailyResult = getDailyChallengeResult(dailyProgress, "2026-06-04");
assert.equal(dailyResult.stars, 3);
assert.equal(dailyResult.moves, 0);
assert.equal(dailyResult.elapsedMs, 3000);
assert.equal(getDailyCompletedCount(dailyProgress), 1);
assert.equal(getDailyTotalStars(dailyProgress), 3);
assert.equal(getNextDailyChallengeToPlay(dailyProgress, new Date(2026, 5, 7)).id, "2026-01-01");
assert.deepEqual(getDailyStreakStats(dailyProgress, new Date(2026, 5, 5)), {
  current: 1,
  best: 1,
  completedToday: false,
  dueToday: true,
  totalCompleted: 1,
  totalStars: 3
});
const worseDailyProgress = recordDailyChallengeResult(
  dailyProgress,
  {
    ...completedDailyState.completedHistory[0],
    stars: 1,
    moves: 8
  },
  6000,
  2000
);
assert.deepEqual(
  getDailyChallengeResult(worseDailyProgress, "2026-06-04"),
  dailyResult
);

const weeklyState = createGameState({
  modeId: MODE_IDS.DAILY,
  modeOptions: {
    challengeType: WEEKLY_CHALLENGE_TYPE,
    weeklyId: "2026-W01"
  },
  startedAt: 2100
});
assert.equal(getWeeklyChallenge("2026-W01").seed, "CC-WEEKLY-2026-W01");
assert.equal(weeklyState.seed, "CC-WEEKLY-2026-W01");
assert.equal(weeklyState.run.challengeId, "2026-W01");
assert.equal(weeklyState.run.challengeType, WEEKLY_CHALLENGE_TYPE);
assert.equal(weeklyState.run.totalCards, 5);
const weeklyProgress = recordDailyChallengeResult(
  createEmptyProgress(),
  {
    modeId: MODE_IDS.DAILY,
    modeOptions: {
      challengeType: WEEKLY_CHALLENGE_TYPE,
      weeklyId: "2026-W01"
    },
    stars: 3,
    moves: 2,
    resets: 0
  },
  8000,
  2000,
  {
    totalStars: 13,
    completedCards: 5,
    totalMoves: 16,
    totalResets: 1,
    perfectCards: 4,
    bestPerfectStreak: 3
  }
);
assert.equal(getWeeklyChallengeResult(weeklyProgress, "2026-W01").stars, 13);
assert.equal(getWeeklyChallengeResult(weeklyProgress, "2026-W01").cards, 5);
assert.equal(getWeeklyChallengeResult(weeklyProgress, "2026-W01").moves, 16);
assert.equal(getWeeklyCompletedCount(weeklyProgress), 1);
assert.equal(getWeeklyTotalStars(weeklyProgress), 13);
assert.equal(getNextWeeklyChallengeToPlay(weeklyProgress, new Date(2026, 5, 7)).id, "2026-W02");

const finalTowerLevel = TOWER_LEVELS.at(-1);
const finalTowerLevelId = finalTowerLevel.id;
const finalTowerMaxStars = getTowerMaxStars();
assert.equal(TOWER_LEVELS.length, 12);
assert.equal(finalTowerMaxStars, 36);

const towerState = createGameState({
  modeId: MODE_IDS.TOWER,
  modeOptions: {
    levelId: finalTowerLevelId
  },
  startedAt: 3000
});
assert.equal(towerState.modeId, MODE_IDS.TOWER);
assert.equal(towerState.modeLabel, "Torre");
assert.equal(towerState.seed, finalTowerLevel.seed);
assert.equal(towerState.run.levelId, finalTowerLevelId);
assert.ok(towerState.moveLimit >= towerState.optimalMoves);
assert.equal(towerState.starTargets.one, towerState.moveLimit);
const completedTowerState = advanceToNextCard({
  ...towerState,
  target: towerState.board,
  solved: true,
  moves: 0,
  currentCardResult: createCardResult(0, towerState.starTargets)
});
assert.equal(completedTowerState.run.status, "finished");
assert.equal(completedTowerState.completedHistory[0].moveLimit, towerState.moveLimit);

const towerLevelOneState = createGameState({
  modeId: MODE_IDS.TOWER,
  modeOptions: {
    levelId: "tower-01"
  },
  startedAt: 3200
});
const completedTowerLevelOneState = advanceToNextCard({
  ...towerLevelOneState,
  target: towerLevelOneState.board,
  solved: true,
  moves: 0,
  currentCardResult: createCardResult(0, towerLevelOneState.starTargets)
});

const firstTowerProgress = recordTowerLevelResult(
  createEmptyProgress(),
  {
    ...completedTowerState.completedHistory[0],
    stars: 2,
    moves: 6,
    resets: 1,
    secretPurple: false
  },
  5000
);
assert.equal(getTowerLevelResult(firstTowerProgress, finalTowerLevelId).stars, 2);
assert.equal(getTowerTotalStars(firstTowerProgress), 2);
assert.equal(isTowerLevelUnlocked(createEmptyProgress(), "tower-01"), true);
assert.equal(isTowerLevelUnlocked(createEmptyProgress(), "tower-02"), false);
assert.equal(resolveTowerLevelId(createEmptyProgress(), finalTowerLevelId), "tower-01");
assert.equal(getNextTowerLevelId("tower-01"), "tower-02");

const towerFirstLevelProgress = recordTowerLevelResult(
  createEmptyProgress(),
  completedTowerLevelOneState.completedHistory[0],
  5500
);
assert.equal(isTowerLevelUnlocked(towerFirstLevelProgress, "tower-02"), true);
assert.equal(resolveTowerLevelId(towerFirstLevelProgress, finalTowerLevelId), "tower-02");
const betterTowerProgress = recordTowerLevelResult(
  firstTowerProgress,
  {
    ...completedTowerState.completedHistory[0],
    stars: 3,
    moves: 5,
    resets: 0,
    secretPurple: false
  },
  6000
);
assert.equal(getTowerLevelResult(betterTowerProgress, finalTowerLevelId).stars, 3);
assert.equal(getTowerLevelResult(betterTowerProgress, finalTowerLevelId).moves, 5);
assert.equal(getTowerTotalStars(betterTowerProgress), 3);
const worseTowerProgress = recordTowerLevelResult(
  betterTowerProgress,
  {
    ...completedTowerState.completedHistory[0],
    stars: 1,
    moves: 8,
    resets: 0,
    secretPurple: false
  },
  7000
);
assert.deepEqual(
  getTowerLevelResult(worseTowerProgress, finalTowerLevelId),
  getTowerLevelResult(betterTowerProgress, finalTowerLevelId)
);
const fakeStorage = createFakeStorage();
saveProgress(betterTowerProgress, fakeStorage);
assert.equal(fakeStorage.has(PROGRESS_STORAGE_KEY), true);
assert.deepEqual(loadProgress(fakeStorage), betterTowerProgress);

let explorationMapState = createExplorationState("CC-EXP-TEST");
const explorationMapStateAgain = createExplorationState("CC-EXP-TEST");
assert.equal(explorationMapState.size, explorationMapStateAgain.size);
assert.deepEqual(explorationMapState.chests, explorationMapStateAgain.chests);
assert.equal(getExplorationStats(explorationMapState).lives, 5);
assert.equal(getExplorationStats(explorationMapState).openedChests, 0);
assert.ok(getExplorationStats(explorationMapState).totalChests > 0);
const movedExplorationMap = moveExplorer(explorationMapState, "right");
assert.equal(movedExplorationMap.player.x, explorationMapState.player.x + 1);
assert.equal(movedExplorationMap.player.y, explorationMapState.player.y);
assert.equal(getChestAt(explorationMapState, explorationMapState.player), null);
const explorationChest = explorationMapState.chests[0];
explorationMapState = startExplorationChestAttempt(explorationMapState, explorationChest.id);
assert.equal(explorationMapState.activeChestId, explorationChest.id);
assert.equal(explorationMapState.chests[0].attempts, 1);
explorationMapState = completeExplorationChest(explorationMapState, {
  modeOptions: {
    chestId: explorationChest.id
  },
  stars: 3,
  moves: 4
});
assert.equal(getExplorationStats(explorationMapState).openedChests, 1);
assert.equal(explorationMapState.loot.length, 1);
assert.equal(explorationMapState.chests[0].opened, true);

let failedExplorationMap = createExplorationState("CC-EXP-FAIL");
const failedChest = failedExplorationMap.chests[0];
failedExplorationMap = startExplorationChestAttempt(failedExplorationMap, failedChest.id);
failedExplorationMap = completeExplorationChest(failedExplorationMap, {
  modeOptions: {
    chestId: failedChest.id
  },
  stars: 0,
  moves: 12
});
assert.equal(failedExplorationMap.lives, 4);
assert.equal(failedExplorationMap.chests[0].opened, false);

const explorationState = createGameState({
  modeId: MODE_IDS.EXPLORATION,
  modeOptions: {
    mapSeed: "CC-EXP-TEST",
    chestId: explorationChest.id,
    attempt: 1
  },
  startedAt: 8800
});
assert.equal(explorationState.modeId, MODE_IDS.EXPLORATION);
assert.equal(explorationState.modeLabel, "Exploracion");
assert.equal(explorationState.run.totalCards, 1);
assert.equal(explorationState.run.chestId, explorationChest.id);
const completedExplorationState = advanceToNextCard({
  ...explorationState,
  target: explorationState.board,
  solved: true,
  moves: 0,
  currentCardResult: createCardResult(0, explorationState.starTargets)
});
assert.equal(completedExplorationState.run.status, "finished");
assert.equal(completedExplorationState.completedHistory[0].modeId, MODE_IDS.EXPLORATION);

const audioStorage = createFakeStorage();
const soundEngine = createSoundEngine(audioStorage);
assert.equal(soundEngine.getSettings().muted, false);
assert.equal(soundEngine.setVolume(2).volume, 1);
assert.equal(soundEngine.toggleMuted().muted, true);
assert.deepEqual(loadAudioSettings(audioStorage), {
  muted: true,
  volume: 1
});

const homeRoot = { innerHTML: "" };
renderHome(homeRoot, {
  seed: "daily-test-seed",
  selectedModeId: MODE_IDS.INFINITE,
  modeOptions: {
    [MODE_IDS.TIME_ATTACK]: {
      durationSeconds: 120
    },
    [MODE_IDS.DAILY]: {
      dailyId: "2026-06-04"
    },
    [MODE_IDS.TOWER]: {
      levelId: "tower-03"
    }
  },
  hasActiveRun: true,
  activeRun: {
    modeId: MODE_IDS.INFINITE,
    completedCards: 2
  }
});
assert.match(homeRoot.innerHTML, /Nueva partida infinita/);
assert.match(homeRoot.innerHTML, /daily-test-seed/);
assert.match(homeRoot.innerHTML, /infinite-score-card/);
assert.match(homeRoot.innerHTML, /infinite-stat-strip/);
assert.match(homeRoot.innerHTML, /<small>Runs<\/small>/);
assert.match(homeRoot.innerHTML, /<small>Total<\/small>/);
assert.match(homeRoot.innerHTML, /data-menu-action="start-mode"/);
assert.match(homeRoot.innerHTML, /data-menu-action="select-mode"/);
assert.match(homeRoot.innerHTML, /Continuar/);
assert.match(homeRoot.innerHTML, /Infinito \| 2 cartas/);
assert.match(homeRoot.innerHTML, /resume-run-button--primary/);
assert.match(homeRoot.innerHTML, /home-play-button--secondary/);
assert.match(homeRoot.innerHTML, /Tutorial/);
assert.match(homeRoot.innerHTML, /Contra reloj/);
assert.match(homeRoot.innerHTML, /Daily/);
assert.match(homeRoot.innerHTML, /Torre/);
assert.match(homeRoot.innerHTML, /Exploracion/);
assert.match(homeRoot.innerHTML, /Historia/);
assert.match(homeRoot.innerHTML, /1v1/);
assert.match(homeRoot.innerHTML, /Records/);
assert.match(homeRoot.innerHTML, /home-shell--hybrid/);
assert.match(homeRoot.innerHTML, /home-hybrid-layout/);
assert.doesNotMatch(homeRoot.innerHTML, /App arcade/);
assert.doesNotMatch(homeRoot.innerHTML, /APP ARCADE/);
assert.match(homeRoot.innerHTML, /menu-preview-card--infinite/);
assert.match(homeRoot.innerHTML, /infinite-preview-card--front/);
assert.match(homeRoot.innerHTML, /infinite-preview-card--middle/);
assert.match(homeRoot.innerHTML, /infinite-preview-card--back/);
assert.match(
  homeRoot.innerHTML,
  /menu-preview-cell--light[\s\S]*menu-preview-cell--dark[\s\S]*menu-preview-cell--light[\s\S]*menu-preview-cell--dark[\s\S]*menu-preview-cell--light[\s\S]*menu-preview-cell--dark[\s\S]*menu-preview-cell--light[\s\S]*menu-preview-cell--dark[\s\S]*menu-preview-cell--light/
);
assert.match(homeRoot.innerHTML, /data-audio-toggle="true"/);
assert.match(homeRoot.innerHTML, /data-audio-volume="true"/);
assert.equal(HOME_VARIANTS.length, 1);
assert.deepEqual(HOME_VARIANTS.map((variant) => variant.id), [
  "hybrid"
]);
assert.doesNotMatch(homeRoot.innerHTML, /data-home-variant/);

for (const variant of HOME_VARIANTS) {
  const variantRoot = { innerHTML: "" };
  renderHome(variantRoot, {
    seed: "variant-seed",
    selectedModeId: MODE_IDS.INFINITE,
    homeVariant: variant.id,
    modeOptions: {
      [MODE_IDS.TIME_ATTACK]: {
        durationSeconds: 120
      }
    }
  });
  assert.match(variantRoot.innerHTML, new RegExp(`home-shell--${variant.id}`));
  assert.match(variantRoot.innerHTML, /Nueva partida infinita/);
}

const timeAttackHomeRoot = { innerHTML: "" };
renderHome(timeAttackHomeRoot, {
  seed: "clock-seed",
  selectedModeId: MODE_IDS.TIME_ATTACK,
  modeOptions: {
    [MODE_IDS.TIME_ATTACK]: {
      durationSeconds: 300
    }
  }
});
assert.match(timeAttackHomeRoot.innerHTML, /Nueva contra reloj/);
assert.match(timeAttackHomeRoot.innerHTML, /5 min/);
assert.match(timeAttackHomeRoot.innerHTML, /option-chip--active/);
assert.match(timeAttackHomeRoot.innerHTML, /menu-preview-card--time/);
assert.match(timeAttackHomeRoot.innerHTML, /time-preview-clock/);
assert.match(timeAttackHomeRoot.innerHTML, /time-preview-durations/);
assert.match(timeAttackHomeRoot.innerHTML, /time-preview-stage--300/);
assert.match(timeAttackHomeRoot.innerHTML, /--time-preview-cycle: 4.8s/);
assert.match(timeAttackHomeRoot.innerHTML, /5:00/);
assert.match(timeAttackHomeRoot.innerHTML, /time-preview-duration--active[\s\S]*5/);

const tenMinuteTimeAttackHomeRoot = { innerHTML: "" };
renderHome(tenMinuteTimeAttackHomeRoot, {
  seed: "clock-seed",
  selectedModeId: MODE_IDS.TIME_ATTACK,
  modeOptions: {
    [MODE_IDS.TIME_ATTACK]: {
      durationSeconds: 600
    }
  }
});
assert.match(tenMinuteTimeAttackHomeRoot.innerHTML, /time-preview-stage--600/);
assert.match(tenMinuteTimeAttackHomeRoot.innerHTML, /--time-preview-cycle: 6.2s/);
assert.match(tenMinuteTimeAttackHomeRoot.innerHTML, /10:00/);
assert.match(tenMinuteTimeAttackHomeRoot.innerHTML, /time-preview-duration--active[\s\S]*10/);

const tutorialHomeRoot = { innerHTML: "" };
renderHome(tutorialHomeRoot, {
  selectedModeId: MODE_IDS.TUTORIAL
});
assert.match(tutorialHomeRoot.innerHTML, /Empezar tutorial/);
assert.match(tutorialHomeRoot.innerHTML, /5 lecciones cortas/);
assert.match(tutorialHomeRoot.innerHTML, /Movimiento, giro, espejos, combo y caballo/);
assert.match(tutorialHomeRoot.innerHTML, /menu-preview-card--tutorial/);
assert.match(tutorialHomeRoot.innerHTML, /tutorial-preview-piece--knight/);
assert.match(tutorialHomeRoot.innerHTML, /tutorial-preview-piece--queen/);
assert.match(tutorialHomeRoot.innerHTML, /tutorial-preview-cue--rotate/);
assert.match(tutorialHomeRoot.innerHTML, /tutorial-preview-cue--flip/);

const dailyHomeRoot = { innerHTML: "" };
renderHome(dailyHomeRoot, {
  selectedModeId: MODE_IDS.DAILY,
  modeOptions: {
    [MODE_IDS.DAILY]: {
      dailyId: "2026-06-10"
    }
  },
  progress: dailyProgress
});
assert.match(dailyHomeRoot.innerHTML, /Abrir archivo daily/);
assert.match(dailyHomeRoot.innerHTML, /Daily 7 de junio/);
assert.match(dailyHomeRoot.innerHTML, /CC-DAILY-2026-06-07/);
assert.match(dailyHomeRoot.innerHTML, /data-menu-action="open-daily"/);
assert.match(dailyHomeRoot.innerHTML, /menu-preview-card--daily/);
assert.match(dailyHomeRoot.innerHTML, /daily-preview-calendar/);
assert.match(dailyHomeRoot.innerHTML, /daily-preview-day--active/);
assert.match(dailyHomeRoot.innerHTML, /daily-preview-streak/);
assert.match(dailyHomeRoot.innerHTML, /Racha actual/);
assert.match(dailyHomeRoot.innerHTML, /1 dias \| 3 estrellas \| racha/);
assert.doesNotMatch(dailyHomeRoot.innerHTML, /data-menu-action="daily-prev-month"/);

const dailyViewRoot = { innerHTML: "" };
renderHome(dailyViewRoot, {
  homeView: "daily",
  selectedModeId: MODE_IDS.DAILY,
  modeOptions: {
    [MODE_IDS.DAILY]: {
      dailyId: "2026-06-10"
    }
  },
  progress: dailyProgress
});
assert.match(dailyViewRoot.innerHTML, /daily-shell/);
assert.match(dailyViewRoot.innerHTML, /Archivo Daily/);
assert.match(dailyViewRoot.innerHTML, /data-menu-action="close-daily"/);
assert.match(dailyViewRoot.innerHTML, /Jugar daily/);
assert.match(dailyViewRoot.innerHTML, /Daily 7 de junio/);
assert.match(dailyViewRoot.innerHTML, /CC-DAILY-2026-06-07/);
assert.match(dailyViewRoot.innerHTML, /data-menu-action="select-daily"/);
assert.match(dailyViewRoot.innerHTML, /data-menu-action="select-weekly"/);
assert.match(dailyViewRoot.innerHTML, /Siguiente pendiente: Daily 1 de enero/);
assert.match(dailyViewRoot.innerHTML, /Tu mejor/);
assert.match(dailyViewRoot.innerHTML, /Ranking local/);
assert.match(dailyViewRoot.innerHTML, /Racha actual/);
assert.match(dailyViewRoot.innerHTML, /Weekly Challenge/);
assert.match(dailyViewRoot.innerHTML, /Proximamente/);
assert.match(dailyViewRoot.innerHTML, /option-chip--completed/);
assert.match(dailyViewRoot.innerHTML, /option-chip--locked/);
assert.match(dailyViewRoot.innerHTML, /Daily 10 de junio, bloqueado/);
assert.match(dailyViewRoot.innerHTML, /3 estrellas, 0 movs/);

const weeklyHomeRoot = { innerHTML: "" };
renderHome(weeklyHomeRoot, {
  selectedModeId: MODE_IDS.DAILY,
  modeOptions: {
    [MODE_IDS.DAILY]: {
      challengeType: WEEKLY_CHALLENGE_TYPE,
      weeklyId: "2026-W01"
    }
  },
  progress: weeklyProgress
});
assert.match(weeklyHomeRoot.innerHTML, /Abrir archivo daily/);
assert.match(weeklyHomeRoot.innerHTML, /Weekly 1/);
assert.match(weeklyHomeRoot.innerHTML, /CC-WEEKLY-2026-W01/);

const weeklyViewRoot = { innerHTML: "" };
renderHome(weeklyViewRoot, {
  homeView: "daily",
  selectedModeId: MODE_IDS.DAILY,
  modeOptions: {
    [MODE_IDS.DAILY]: {
      challengeType: WEEKLY_CHALLENGE_TYPE,
      weeklyId: "2026-W01"
    }
  },
  progress: weeklyProgress
});
assert.match(weeklyViewRoot.innerHTML, /Jugar weekly/);
assert.match(weeklyViewRoot.innerHTML, /Weekly 1/);
assert.match(weeklyViewRoot.innerHTML, /CC-WEEKLY-2026-W01/);
assert.match(weeklyHomeRoot.innerHTML, /13 estrellas, 5 cartas, 16 movs/);
assert.match(weeklyViewRoot.innerHTML, /13 estrellas, 5 cartas, 16 movs/);
assert.match(weeklyViewRoot.innerHTML, /Ranking weekly/);
assert.match(weeklyViewRoot.innerHTML, /weekly-chip--completed/);

const dailyRenderRoot = { innerHTML: "" };
renderGame(dailyRenderRoot, dailyState, {
  progress: dailyProgress
});
assert.match(dailyRenderRoot.innerHTML, /Daily actual/);
assert.match(dailyRenderRoot.innerHTML, /Daily 4 de junio/);
assert.match(dailyRenderRoot.innerHTML, /Tu mejor: 3 estrellas \| 0 movs \| 3s/);

const completedDailyRenderRoot = { innerHTML: "" };
renderGame(completedDailyRenderRoot, completedDailyState, {
  progress: dailyProgress
});
assert.match(completedDailyRenderRoot.innerHTML, /run-summary--daily/);
assert.match(completedDailyRenderRoot.innerHTML, /Archivo Daily/);
assert.match(completedDailyRenderRoot.innerHTML, /Daily 4 de junio completado/);
assert.match(completedDailyRenderRoot.innerHTML, /Mejor marca guardada para este dia/);
assert.match(completedDailyRenderRoot.innerHTML, /run-summary__outcome/);
assert.match(completedDailyRenderRoot.innerHTML, /3 estrellas \| 0 movs/);
assert.match(completedDailyRenderRoot.innerHTML, /Mejor guardada/);
assert.match(completedDailyRenderRoot.innerHTML, /Siguiente pendiente/);
assert.match(completedDailyRenderRoot.innerHTML, /data-menu-action="start-next-daily"/);
assert.match(completedDailyRenderRoot.innerHTML, /Reintentar este dia/);

const towerHomeRoot = { innerHTML: "" };
renderHome(towerHomeRoot, {
  selectedModeId: MODE_IDS.TOWER,
  modeOptions: {
    [MODE_IDS.TOWER]: {
      levelId: finalTowerLevelId
    }
  },
  progress: betterTowerProgress
});
assert.match(towerHomeRoot.innerHTML, /Subir torre/);
assert.match(towerHomeRoot.innerHTML, /Nivel 12: Cumbre/);
assert.match(towerHomeRoot.innerHTML, /Mejor: 3 estrellas, 5 movs/);
assert.match(towerHomeRoot.innerHTML, /3\/36 estrellas/);
assert.match(towerHomeRoot.innerHTML, /data-menu-action="open-tower"/);
assert.match(towerHomeRoot.innerHTML, /menu-preview-card--tower/);
assert.match(towerHomeRoot.innerHTML, /tower-menu-preview__spire/);
assert.match(towerHomeRoot.innerHTML, /tower-menu-preview__floor--active/);
assert.match(towerHomeRoot.innerHTML, /tower-menu-preview__floor--locked/);
assert.doesNotMatch(towerHomeRoot.innerHTML, /APP ARCADE/);

const completedTowerRenderRoot = { innerHTML: "" };
const completedTowerProgress = recordTowerLevelResult(
  createEmptyProgress(),
  completedTowerState.completedHistory[0],
  5000
);
renderGame(completedTowerRenderRoot, completedTowerState, {
  progress: completedTowerProgress
});
assert.match(completedTowerRenderRoot.innerHTML, /run-summary--tower/);
assert.match(completedTowerRenderRoot.innerHTML, /Piso completado/);
assert.match(completedTowerRenderRoot.innerHTML, /Nivel 12: Cumbre completado/);
assert.match(completedTowerRenderRoot.innerHTML, /Mejor marca del nivel actualizada/);
assert.match(completedTowerRenderRoot.innerHTML, /run-summary__outcome/);
assert.match(completedTowerRenderRoot.innerHTML, /3 estrellas \| 0 movs/);
assert.match(completedTowerRenderRoot.innerHTML, /Mejor nivel/);
assert.match(completedTowerRenderRoot.innerHTML, /Repetir cumbre/);
assert.match(completedTowerRenderRoot.innerHTML, /Reintentar nivel/);
assert.match(completedTowerRenderRoot.innerHTML, /Ver torre/);
assert.match(completedTowerRenderRoot.innerHTML, /data-menu-action="restart-tower-level"/);
assert.match(completedTowerRenderRoot.innerHTML, /data-menu-action="open-tower"/);

const towerViewRoot = { innerHTML: "" };
renderHome(towerViewRoot, {
  selectedModeId: MODE_IDS.TOWER,
  homeView: "tower",
  modeOptions: {
    [MODE_IDS.TOWER]: {
      levelId: finalTowerLevelId
    }
  },
  progress: betterTowerProgress
});
assert.match(towerViewRoot.innerHTML, /tower-view/);
assert.match(towerViewRoot.innerHTML, /tower-node__star--filled/);
assert.match(towerViewRoot.innerHTML, /aria-label="Nivel 12 Cumbre, 3 de 3 estrellas"/);
assert.match(towerViewRoot.innerHTML, /data-menu-action="select-tower-level"/);
assert.match(towerViewRoot.innerHTML, /data-menu-action="start-tower"/);

const lockedTowerHomeRoot = { innerHTML: "" };
renderHome(lockedTowerHomeRoot, {
  selectedModeId: MODE_IDS.TOWER,
  homeView: "tower",
  modeOptions: {
    [MODE_IDS.TOWER]: {
      levelId: finalTowerLevelId
    }
  },
  progress: createEmptyProgress()
});
assert.match(lockedTowerHomeRoot.innerHTML, /Nivel 1: Entrada/);
assert.match(lockedTowerHomeRoot.innerHTML, /tower-floor--locked/);
assert.match(lockedTowerHomeRoot.innerHTML, /aria-label="Nivel 12 Cumbre, bloqueado"/);

const nextTowerHomeRoot = { innerHTML: "" };
renderHome(nextTowerHomeRoot, {
  selectedModeId: MODE_IDS.TOWER,
  modeOptions: {
    [MODE_IDS.TOWER]: {
      levelId: "tower-02"
    }
  },
  progress: towerFirstLevelProgress
});
assert.match(nextTowerHomeRoot.innerHTML, /Nivel 2: Raices/);

const explorationHomeRoot = { innerHTML: "" };
renderHome(explorationHomeRoot, {
  selectedModeId: MODE_IDS.EXPLORATION,
  homeView: "exploration",
  explorationState: createExplorationState("CC-EXP-UI")
});
assert.match(explorationHomeRoot.innerHTML, /exploration-view/);
assert.match(explorationHomeRoot.innerHTML, /Modo Exploracion/);
assert.match(explorationHomeRoot.innerHTML, /exploration-map/);
assert.match(explorationHomeRoot.innerHTML, /data-menu-action="move-explorer"/);
assert.match(explorationHomeRoot.innerHTML, /data-menu-action="new-exploration"/);
assert.match(explorationHomeRoot.innerHTML, /Explora hasta un cofre/);

const explorationModeHomeRoot = { innerHTML: "" };
renderHome(explorationModeHomeRoot, {
  selectedModeId: MODE_IDS.EXPLORATION,
  modeOptions: {
    [MODE_IDS.TIME_ATTACK]: {
      durationSeconds: 120
    }
  }
});
assert.match(explorationModeHomeRoot.innerHTML, /menu-preview-card--exploration/);
assert.match(explorationModeHomeRoot.innerHTML, /data-menu-action="open-exploration"/);
assert.match(explorationModeHomeRoot.innerHTML, /Explorar mapa/);

const completedExplorationRenderRoot = { innerHTML: "" };
renderGame(completedExplorationRenderRoot, completedExplorationState);
assert.match(completedExplorationRenderRoot.innerHTML, /run-summary--exploration/);
assert.match(completedExplorationRenderRoot.innerHTML, /Exploracion/);
assert.match(completedExplorationRenderRoot.innerHTML, /Cofre resuelto/);
assert.match(completedExplorationRenderRoot.innerHTML, /Loot disponible/);
assert.match(completedExplorationRenderRoot.innerHTML, /Volver al mapa/);
assert.match(completedExplorationRenderRoot.innerHTML, /data-menu-action="return-exploration"/);

assert.deepEqual(getLegalDestinations(sampleLayout, "rook").sort(), [1, 2, 3]);
assert.deepEqual(getLegalDestinations(sampleLayout, "bishop").sort(), [2]);
assert.deepEqual(getLegalDestinations(sampleLayout, "king").sort(), [3, 7]);
assert.deepEqual(getLegalDestinations(knightLayout, "knight").sort(), [5, 7]);
assert.deepEqual(
  getLegalDestinations({ ...knightLayout, knight: 4 }, "knight"),
  []
);

assert.equal(transformCell(0, applyTransformAction(IDENTITY_TRANSFORM, "rotateCW")), 2);
assert.equal(transformCell(0, applyTransformAction(IDENTITY_TRANSFORM, "rotateCCW")), 6);
assert.equal(transformCell(2, applyTransformAction(IDENTITY_TRANSFORM, "flipH")), 0);
assert.equal(transformCell(0, applyTransformAction(IDENTITY_TRANSFORM, "flipV")), 6);

const rotateCW = applyTransformAction(IDENTITY_TRANSFORM, "rotateCW");
const flipV = applyTransformAction(IDENTITY_TRANSFORM, "flipV");
const flipH = applyTransformAction(IDENTITY_TRANSFORM, "flipH");
const rotateThenFlipV = applyTransformAction(rotateCW, "flipV");
const rotateThenFlipH = applyTransformAction(rotateCW, "flipH");
const rotateFlipVFlipV = applyTransformAction(rotateThenFlipV, "flipV");
assert.equal(
  transformCell(0, rotateThenFlipV),
  transformCell(transformCell(0, rotateCW), flipV)
);
assert.equal(
  transformCell(0, rotateThenFlipH),
  transformCell(transformCell(0, rotateCW), flipH)
);
assert.deepEqual(
  transformLayout(sampleLayout, rotateThenFlipV),
  transformLayout(transformLayout(sampleLayout, rotateCW), flipV)
);
assert.deepEqual(
  transformLayout(sampleLayout, rotateFlipVFlipV),
  transformLayout(sampleLayout, rotateCW)
);
assert.equal(transformLabel(rotateThenFlipV), "+90&deg; + V");
assert.equal(transformLabel(rotateFlipVFlipV), "+90&deg;");
assert.equal(new Set(listUsefulTransforms().map(transformKey)).size, 8);

const moved = movePiece(sampleLayout, "rook", 1);
assert.equal(moved.rook, 1);
assert.equal(movePiece(sampleLayout, "rook", 4), null);

const oneMoveTarget = {
  ...sampleLayout,
  rook: 1
};
const oneMoveStarTargets = {
  three: 1,
  two: 3,
  one: 5
};
const strategicUndoStart = {
  modeId: MODE_IDS.INFINITE,
  initialBoard: sampleLayout,
  board: sampleLayout,
  target: sampleLayout,
  targetTransform: IDENTITY_TRANSFORM,
  starTargets: oneMoveStarTargets,
  selectedPieceId: null,
  legalDestinations: [],
  moves: 0,
  resets: 0,
  optimalMoves: 1,
  currentCardNumber: 1,
  completedCards: 0,
  currentCardResult: null,
  lastCompletedCard: null,
  completedHistory: [],
  actions: [],
  moveLog: [],
  history: [],
  status: "Lista",
  solved: false
};
const strategicUndoAfterFirst = applyBoardMove(strategicUndoStart, "rook", 1);
const strategicUndoAfterSecond = applyBoardMove(strategicUndoAfterFirst, "queen", 7);
const strategicUndoOnce = undo(strategicUndoAfterSecond);
const strategicUndoTwice = undo(strategicUndoOnce);
assert.equal(strategicUndoAfterSecond.history.length, 2);
assert.equal(strategicUndoOnce.moves, 1);
assert.equal(strategicUndoOnce.history.length, 0);
assert.equal(strategicUndoOnce.board.rook, 1);
assert.equal(strategicUndoOnce.board.queen, 8);
assert.deepEqual(strategicUndoOnce.actions, strategicUndoAfterFirst.actions);
assert.deepEqual(strategicUndoTwice, strategicUndoOnce);
const strategicUndoAfterNewMove = applyBoardMove(strategicUndoOnce, "queen", 7);
assert.equal(strategicUndoAfterNewMove.history.length, 1);
const strategicUndoButtonRoot = { innerHTML: "" };
renderGame(strategicUndoButtonRoot, strategicUndoOnce);
assert.match(strategicUndoButtonRoot.innerHTML, /data-action="undo"[\s\S]*disabled/);
const solvedState = applyBoardMove(
  {
    initialBoard: sampleLayout,
    board: sampleLayout,
    target: oneMoveTarget,
    targetTransform: IDENTITY_TRANSFORM,
    starTargets: oneMoveStarTargets,
    selectedPieceId: "rook",
    legalDestinations: [1],
    moves: 0,
    resets: 0,
    optimalMoves: 1,
    currentCardNumber: 1,
    completedCards: 0,
    currentCardResult: null,
    lastCompletedCard: null,
    completedHistory: [],
    moveLog: [],
    history: [],
    status: "Lista",
    solved: false
  },
  "rook",
  1
);

assert.equal(solvedState.board.rook, 1);
assert.equal(solvedState.completedCards, 0);
assert.equal(solvedState.currentCardNumber, 1);
assert.equal(solvedState.moves, 1);
assert.equal(solvedState.resets, 0);
assert.equal(solvedState.solved, true);
assert.equal(solvedState.status, "Completada");
assert.deepEqual(solvedState.currentCardResult, {
  moves: 1,
  stars: 3,
  secretPurple: false
});
assert.deepEqual(solvedState.moveLog, [
  {
    type: "piece",
    pieceId: "rook",
    from: 0,
    to: 1,
    moveNumber: 1
  }
]);
assert.deepEqual(solvedState.actions, [
  {
    type: "movePiece",
    pieceId: "rook",
    from: 0,
    to: 1,
    moveNumber: 1
  }
]);

const advancedState = advanceToNextCard(solvedState, () => 0.42);
assert.equal(advancedState.modeId, MODE_IDS.INFINITE);
assert.equal(advancedState.run.modeId, MODE_IDS.INFINITE);
assert.equal(advancedState.run.completedCards, 1);
assert.equal(advancedState.run.totalMoves, 1);
assert.equal(advancedState.run.totalResets, 0);
assert.equal(advancedState.run.totalStars, 3);
assert.equal(advancedState.run.bestPerfectStreak, 1);
assert.deepEqual(advancedState.initialBoard, advancedState.board);
assert.equal(advancedState.board.rook, 1);
assert.equal(advancedState.completedCards, 1);
assert.equal(advancedState.currentCardNumber, 2);
assert.equal(advancedState.moves, 0);
assert.equal(advancedState.resets, 0);
assert.equal(advancedState.solved, false);
assert.equal(advancedState.status, "Lista");
assert.deepEqual(advancedState.starTargets, {
  three: advancedState.optimalMoves,
  two: advancedState.optimalMoves + 2,
  one: advancedState.optimalMoves + 4
});
assert.deepEqual(advancedState.lastCompletedCard, {
  cardNumber: 1,
  moves: 1,
  objective: 1,
  resets: 0,
  stars: 3,
  secretPurple: false
});
assert.equal(advancedState.completedHistory.length, 1);
assert.equal(advancedState.completedHistory[0].completedCards, 1);
assert.equal(advancedState.completedHistory[0].resets, 0);
assert.deepEqual(advancedState.completedHistory[0].initialBoard, sampleLayout);
assert.deepEqual(advancedState.completedHistory[0].actions, solvedState.actions);
assert.deepEqual(advancedState.completedHistory[0].moveLog, solvedState.moveLog);
assert.equal(advancedState.completedHistory[0].replay.modeId, MODE_IDS.INFINITE);
assert.equal(advancedState.completedHistory[0].replay.cardNumber, 1);
assert.equal(advancedState.completedHistory[0].replay.resets, 0);
assert.deepEqual(advancedState.completedHistory[0].replay.actions, solvedState.actions);
assert.equal(validateCardReplay(advancedState.completedHistory[0].replay), true);
assert.deepEqual(
  replayCard(advancedState.completedHistory[0].replay).board,
  solvedState.board
);
assert.equal(replayCard(advancedState.completedHistory[0].replay).verified, true);
assert.equal(
  replayCard({
    ...advancedState.completedHistory[0].replay,
    actions: [
      {
        ...advancedState.completedHistory[0].replay.actions[0],
        to: 4
      }
    ]
  }).verified,
  false
);
assert.deepEqual(advancedState.actions, []);
assert.deepEqual(advancedState.moveLog, []);
assert.deepEqual(createCardResult(0, oneMoveStarTargets), {
  moves: 0,
  stars: 3,
  secretPurple: true
});

const infiniteProgress = recordInfiniteRunResult(
  createEmptyProgress(),
  advancedState.run,
  5000
);
const infiniteSummary = getInfiniteSummary(infiniteProgress);
assert.equal(infiniteSummary.bestRun.cards, 1);
assert.equal(infiniteSummary.bestRun.stars, 3);
assert.equal(infiniteSummary.bestRun.moves, 1);
assert.equal(infiniteSummary.bestRun.bestPerfectStreak, 1);
assert.equal(infiniteSummary.runsCompleted, 1);
assert.equal(infiniteSummary.totalCards, 1);
assert.equal(infiniteSummary.totalStars, 3);

const infiniteHomeRoot = { innerHTML: "" };
renderHome(infiniteHomeRoot, {
  seed: "daily-test-seed",
  selectedModeId: MODE_IDS.INFINITE,
  progress: infiniteProgress
});
assert.match(infiniteHomeRoot.innerHTML, /1 carta \| 3 estrellas/);
assert.match(infiniteHomeRoot.innerHTML, /infinite-score-card/);
assert.match(infiniteHomeRoot.innerHTML, />100%<\/span>/);
assert.match(infiniteHomeRoot.innerHTML, /Racha 1/);
assert.match(infiniteHomeRoot.innerHTML, /<small>Runs<\/small>/);
assert.match(infiniteHomeRoot.innerHTML, /<small>Total<\/small>/);

const recordsProgress = {
  ...createEmptyProgress(),
  infinite: infiniteProgress.infinite,
  timeAttack: timeAttackProgress.timeAttack,
  daily: {
    challenges: dailyProgress.daily.challenges,
    weekly: weeklyProgress.daily.weekly
  },
  tower: betterTowerProgress.tower
};
const achievementStates = getAchievementStates(recordsProgress);
const achievementStats = getAchievementStats(recordsProgress);
assert.equal(achievementStats.total, achievementStates.length);
assert.ok(achievementStats.unlocked >= 5);
assert.equal(achievementStates.find((achievement) => achievement.id === "first_infinite_run").unlocked, true);
assert.equal(achievementStates.find((achievement) => achievement.id === "tower_crown").unlocked, false);
const collectionStates = getCollectionStates(recordsProgress);
const collectionStats = getCollectionStats(recordsProgress);
assert.equal(collectionStats.total, collectionStates.length);
assert.equal(collectionStates.find((item) => item.id === "board_classic").unlocked, true);
assert.equal(collectionStates.find((item) => item.id === "board_daily_sun").unlocked, true);
assert.equal(collectionStates.find((item) => item.id === "badge_tower_crown").unlocked, false);
const recordsRoot = { innerHTML: "" };
renderHome(recordsRoot, {
  homeView: "records",
  progress: recordsProgress,
  hasActiveRun: true,
  activeRun: {
    modeId: MODE_IDS.TIME_ATTACK,
    completedCards: 2
  }
});
assert.match(recordsRoot.innerHTML, /records-shell/);
assert.match(recordsRoot.innerHTML, /Ranking local/);
assert.match(recordsRoot.innerHTML, /data-menu-action="close-records"/);
assert.match(recordsRoot.innerHTML, /Infinito/);
assert.match(recordsRoot.innerHTML, /Contra reloj/);
assert.match(recordsRoot.innerHTML, /Daily/);
assert.match(recordsRoot.innerHTML, /Weekly/);
assert.match(recordsRoot.innerHTML, /Torre/);
assert.match(recordsRoot.innerHTML, /Mejor run/);
assert.match(recordsRoot.innerHTML, /2 cartas \| 6 estrellas/);
assert.match(recordsRoot.innerHTML, /Daily 4 de junio/);
assert.match(recordsRoot.innerHTML, /Weekly 1/);
assert.match(recordsRoot.innerHTML, /Nivel 12: Cumbre/);
assert.match(recordsRoot.innerHTML, /Continuar/);

const collectionRoot = { innerHTML: "" };
renderHome(collectionRoot, {
  homeView: "collection",
  progress: recordsProgress,
  hasActiveRun: true,
  activeRun: {
    modeId: MODE_IDS.INFINITE,
    completedCards: 3
  }
});
assert.match(collectionRoot.innerHTML, /collection-shell/);
assert.match(collectionRoot.innerHTML, /Logros y coleccion/);
assert.match(collectionRoot.innerHTML, /Primer loop/);
assert.match(collectionRoot.innerHTML, /Mazo vivo/);
assert.match(collectionRoot.innerHTML, /Colecciones/);
assert.match(collectionRoot.innerHTML, /Loop inicial/);
assert.match(collectionRoot.innerHTML, /Amanecer daily/);
assert.match(collectionRoot.innerHTML, /Piedra de torre/);
assert.match(collectionRoot.innerHTML, /collection-item--locked/);
assert.match(collectionRoot.innerHTML, /data-menu-action="close-collection"/);
assert.match(collectionRoot.innerHTML, /Continuar/);

const infiniteActiveRoot = { innerHTML: "" };
renderGame(infiniteActiveRoot, advancedState, {
  progress: infiniteProgress
});
assert.match(infiniteActiveRoot.innerHTML, /data-action="finish"/);
assert.match(infiniteActiveRoot.innerHTML, /Finalizar/);
assert.match(infiniteActiveRoot.innerHTML, /Mejor local: 1 carta \| 3 estrellas \| 100%/);

const finishedInfiniteState = finishRun(advancedState, "Run finalizada", 5000);
const finishedInfiniteRoot = { innerHTML: "" };
renderGame(finishedInfiniteRoot, finishedInfiniteState, {
  progress: infiniteProgress
});
assert.match(finishedInfiniteRoot.innerHTML, /run-summary--infinite/);
assert.match(finishedInfiniteRoot.innerHTML, /Resumen infinito/);
assert.match(finishedInfiniteRoot.innerHTML, /Run infinita finalizada/);
assert.match(finishedInfiniteRoot.innerHTML, /1 carta, 3 estrellas, 1 mov, 1 perfecta y 100%/);
assert.match(finishedInfiniteRoot.innerHTML, /Nuevo mejor registro local/);
assert.match(finishedInfiniteRoot.innerHTML, /run-summary__outcome/);
assert.match(finishedInfiniteRoot.innerHTML, /1 carta \| 3 estrellas/);
assert.match(finishedInfiniteRoot.innerHTML, /Nuevo mejor/);
assert.match(finishedInfiniteRoot.innerHTML, /Nueva run/);
assert.match(finishedInfiniteRoot.innerHTML, /Cartas resueltas/);
assert.match(finishedInfiniteRoot.innerHTML, /Seed de la run/);
assert.match(finishedInfiniteRoot.innerHTML, /Nueva partida infinita/);

const resetState = resetGame({
  ...advancedState,
  initialBoard: sampleLayout,
  board: oneMoveTarget,
  target: oneMoveTarget,
  moves: 3,
  resets: 1,
  actions: solvedState.actions,
  moveLog: solvedState.moveLog,
  history: [
    {
      board: sampleLayout,
      targetTransform: IDENTITY_TRANSFORM,
      moves: 2,
      resets: 1,
      actions: [],
      moveLog: []
    }
  ],
  solved: false,
  currentCardResult: null
});
assert.deepEqual(resetState.board, resetState.initialBoard);
assert.equal(resetState.moves, 0);
assert.equal(resetState.resets, 2);
assert.equal(resetState.solved, false);
assert.deepEqual(resetState.actions, []);
assert.deepEqual(resetState.moveLog, []);
assert.deepEqual(resetState.history, []);

const mockRoot = { innerHTML: "" };
renderGame(mockRoot, {
  board: oneMoveTarget,
  target: oneMoveTarget,
  targetTransform: IDENTITY_TRANSFORM,
  starTargets: oneMoveStarTargets,
  selectedPieceId: null,
  legalDestinations: [],
  moves: 1,
  optimalMoves: 1,
  currentCardNumber: 1,
  completedCards: 0,
  currentCardResult: solvedState.currentCardResult,
  completedHistory: advancedState.completedHistory,
  moveLog: solvedState.moveLog,
  history: [],
  status: "Completada",
  solved: true
}, {
  cardTransition: {
    incomingCardNumber: advancedState.currentCardNumber,
    incomingTransform: advancedState.targetTransform,
    incomingLayout: advancedState.target,
    outgoingCardNumber: solvedState.currentCardNumber,
    outgoingLayout: solvedState.target
  },
  transitionPhase: "dealing"
});
assert.match(mockRoot.innerHTML, /Movimientos/);
assert.match(mockRoot.innerHTML, /Meta/);
assert.match(mockRoot.innerHTML, /3 estrellas/);
assert.match(mockRoot.innerHTML, /Perfecta/);
assert.match(mockRoot.innerHTML, /Buena/);
assert.match(mockRoot.innerHTML, /Completa/);
assert.match(mockRoot.innerHTML, /&#9733;/);
assert.match(mockRoot.innerHTML, /Completadas/);
assert.match(mockRoot.innerHTML, /Reinicios/);
assert.match(mockRoot.innerHTML, /Modos/);
assert.match(mockRoot.innerHTML, /data-audio-toggle="true"/);
assert.match(mockRoot.innerHTML, /Carta 1 completada/);
assert.match(mockRoot.innerHTML, /3 estrellas en 1 mov/);
assert.match(mockRoot.innerHTML, /Historial/);
assert.match(mockRoot.innerHTML, /Pasos/);
assert.match(mockRoot.innerHTML, /Torre/);
assert.match(mockRoot.innerHTML, /A1 a B1/);
assert.match(mockRoot.innerHTML, /move-symbol--piece/);
assert.match(mockRoot.innerHTML, /move-symbol--rook/);
assert.doesNotMatch(mockRoot.innerHTML, /move-index/);
assert.match(mockRoot.innerHTML, /Carta 2/);
assert.match(mockRoot.innerHTML, /app-shell--dealing/);
assert.match(mockRoot.innerHTML, /deck-stack--dealing/);
assert.match(mockRoot.innerHTML, /target-panel--dealing/);
assert.match(mockRoot.innerHTML, /dealt-card--incoming/);
assert.match(mockRoot.innerHTML, /dealt-card--outgoing/);

const tutorialRenderRoot = { innerHTML: "" };
renderGame(tutorialRenderRoot, createGameState({ modeId: MODE_IDS.TUTORIAL }));
assert.match(tutorialRenderRoot.innerHTML, /Guia del tutorial/);
assert.match(tutorialRenderRoot.innerHTML, /Primer movimiento/);
assert.match(tutorialRenderRoot.innerHTML, /Torre A1 a B1/);
assert.match(tutorialRenderRoot.innerHTML, /Practica guiada/);
assert.match(tutorialRenderRoot.innerHTML, /app-shell--tutorial-focus/);
assert.match(tutorialRenderRoot.innerHTML, /is-tutorial-origin/);
assert.match(tutorialRenderRoot.innerHTML, /is-tutorial-destination/);
assert.match(tutorialRenderRoot.innerHTML, /is-tutorial-muted/);
assert.match(tutorialRenderRoot.innerHTML, /target-panel--idle tutorial-muted/);
assert.match(tutorialRenderRoot.innerHTML, /round-actions tutorial-muted/);

const selectedTutorialRoot = { innerHTML: "" };
renderGame(selectedTutorialRoot, selectCell(createGameState({ modeId: MODE_IDS.TUTORIAL }), 0));
assert.match(selectedTutorialRoot.innerHTML, /is-tutorial-destination/);
assert.doesNotMatch(selectedTutorialRoot.innerHTML, /move-dot/);
assert.doesNotMatch(selectedTutorialRoot.innerHTML, /is-legal/);

const finishedTutorialRoot = { innerHTML: "" };
renderGame(finishedTutorialRoot, tutorialState);
assert.match(finishedTutorialRoot.innerHTML, /run-summary--tutorial/);
assert.match(finishedTutorialRoot.innerHTML, /Tutorial completado/);
assert.match(finishedTutorialRoot.innerHTML, /run-summary__outcome/);
assert.match(finishedTutorialRoot.innerHTML, /5 lecciones/);
assert.match(finishedTutorialRoot.innerHTML, /Practica completa/);
assert.match(finishedTutorialRoot.innerHTML, /Infinito o Torre/);
assert.match(finishedTutorialRoot.innerHTML, /Nueva partida infinita/);
assert.match(finishedTutorialRoot.innerHTML, /Probar Torre/);
assert.match(finishedTutorialRoot.innerHTML, /Repetir tutorial/);
assert.match(finishedTutorialRoot.innerHTML, /Ver modos/);
assert.match(finishedTutorialRoot.innerHTML, /data-menu-action="start-infinite"/);
assert.match(finishedTutorialRoot.innerHTML, /data-menu-action="start-tower"/);
assert.match(finishedTutorialRoot.innerHTML, /data-menu-action="restart-tutorial"/);
assert.doesNotMatch(finishedTutorialRoot.innerHTML, /app-shell--tutorial-focus/);

const reviewRoot = { innerHTML: "" };
renderGame(reviewRoot, {
  ...advancedState,
  moves: 0,
  currentCardNumber: 2,
  completedCards: 1,
  starTargets: {
    three: 6,
    two: 8,
    one: 10
  },
  optimalMoves: 6
}, {
  selectedReviewCardNumber: 1,
  selectedReviewStepNumber: 0
});
assert.match(reviewRoot.innerHTML, /Carta 1/);
assert.match(reviewRoot.innerHTML, /<span>Movimientos<\/span>\s*<strong>1<\/strong>/);
assert.match(reviewRoot.innerHTML, /<span>Meta<\/span>\s*<strong>1 mov<\/strong>/);
assert.match(reviewRoot.innerHTML, /<span>Carta<\/span>\s*<strong>1<\/strong>/);
assert.match(reviewRoot.innerHTML, /<span>Completadas<\/span>\s*<strong>1<\/strong>/);
assert.match(reviewRoot.innerHTML, /<span>Reinicios<\/span>\s*<strong>0<\/strong>/);
assert.match(reviewRoot.innerHTML, /3 movs o menos/);
assert.match(reviewRoot.innerHTML, /5 movs o menos/);
assert.match(reviewRoot.innerHTML, /Intentar mejorar resultado/);
assert.match(reviewRoot.innerHTML, /data-review-retry="1"/);
assert.match(reviewRoot.innerHTML, /Volver a la actual/);
assert.match(reviewRoot.innerHTML, /board-panel--review/);
assert.match(reviewRoot.innerHTML, /deck-stack--review/);
assert.match(reviewRoot.innerHTML, /board-grid--review-card/);
assert.match(reviewRoot.innerHTML, /board-grid--review/);
assert.match(reviewRoot.innerHTML, /board-cell--review-light/);
assert.match(reviewRoot.innerHTML, /board-cell--review-dark/);
assert.match(reviewRoot.innerHTML, /Replay visual/);
assert.match(reviewRoot.innerHTML, /data-review-step="0"/);
assert.match(reviewRoot.innerHTML, /data-review-step-next/);
assert.match(reviewRoot.innerHTML, /replay-tick--active/);
assert.match(reviewRoot.innerHTML, /Inicio/);
assert.doesNotMatch(reviewRoot.innerHTML, /is-replay-origin/);
assert.doesNotMatch(reviewRoot.innerHTML, /move-item--active/);
assert.match(reviewRoot.innerHTML, /A1 a B1/);

const reviewStepRoot = { innerHTML: "" };
renderGame(reviewStepRoot, {
  ...advancedState,
  moves: 0,
  currentCardNumber: 2,
  completedCards: 1,
  starTargets: {
    three: 6,
    two: 8,
    one: 10
  },
  optimalMoves: 6
}, {
  selectedReviewCardNumber: 1,
  selectedReviewStepNumber: 1
});
assert.match(reviewStepRoot.innerHTML, /Paso 1/);
assert.match(reviewStepRoot.innerHTML, /1\/1/);
assert.match(reviewStepRoot.innerHTML, /move-item--active/);
assert.match(reviewStepRoot.innerHTML, /is-replay-origin/);
assert.match(reviewStepRoot.innerHTML, /is-replay-destination/);
assert.match(reviewStepRoot.innerHTML, /data-review-step-prev/);

const cardMoveRoot = { innerHTML: "" };
renderGame(cardMoveRoot, {
  ...advancedState,
  moveLog: [
    {
      type: "card",
      action: "flipH",
      moveNumber: 1
    },
    {
      type: "card",
      action: "rotateCW",
      moveNumber: 2
    }
  ]
});
assert.match(cardMoveRoot.innerHTML, /move-symbol--card/);
assert.match(cardMoveRoot.innerHTML, /move-symbol--flipH/);
assert.match(cardMoveRoot.innerHTML, /move-symbol--rotateCW/);
assert.doesNotMatch(cardMoveRoot.innerHTML, /move-index/);

const retrySourceState = {
  ...advancedState,
  completedHistory: [
    {
      ...advancedState.completedHistory[0],
      moves: 5,
      resets: 2,
      stars: 1
    }
  ]
};
const retryState = retryCompletedCard(retrySourceState, 1);
assert.equal(retryState.currentCardNumber, 1);
assert.equal(retryState.completedCards, 0);
assert.equal(retryState.moves, 0);
assert.equal(retryState.resets, 2);
assert.equal(retryState.retrySession.cardNumber, 1);
assert.deepEqual(retryState.board, sampleLayout);
assert.deepEqual(retryState.initialBoard, sampleLayout);
assert.deepEqual(retryState.target, oneMoveTarget);
assert.deepEqual(retryState.targetTransform, IDENTITY_TRANSFORM);
const resetRetryState = resetGame(retryState);
assert.equal(resetRetryState.resets, 3);
const improvedRetryState = applyBoardMove(
  {
    ...resetRetryState,
    selectedPieceId: "rook",
    legalDestinations: [1]
  },
  "rook",
  1
);
const returnedAfterRetry = advanceToNextCard(improvedRetryState, () => 0.2);
assert.equal(returnedAfterRetry.currentCardNumber, retrySourceState.currentCardNumber);
assert.equal(returnedAfterRetry.completedCards, retrySourceState.completedCards);
assert.deepEqual(returnedAfterRetry.board, retrySourceState.board);
assert.equal(returnedAfterRetry.completedHistory[0].moves, 1);
assert.equal(returnedAfterRetry.completedHistory[0].resets, 3);
assert.equal(returnedAfterRetry.completedHistory[0].replay.resets, 3);
assert.equal(returnedAfterRetry.lastCompletedCard.improved, true);
assert.equal(returnedAfterRetry.lastCompletedCard.resets, 3);
assert.equal(returnedAfterRetry.retrySession, null);

const retryNoImproveState = retryCompletedCard(returnedAfterRetry, 1);
assert.equal(retryNoImproveState.resets, 3);
const resetRetryNoImproveState = resetGame(retryNoImproveState);
assert.equal(resetRetryNoImproveState.resets, 4);
const equalMoveRetryState = applyBoardMove(
  {
    ...resetRetryNoImproveState,
    selectedPieceId: "rook",
    legalDestinations: [1]
  },
  "rook",
  1
);
const returnedAfterNoImproveRetry = advanceToNextCard(equalMoveRetryState, () => 0.2);
assert.equal(returnedAfterNoImproveRetry.completedHistory[0].moves, 1);
assert.equal(returnedAfterNoImproveRetry.completedHistory[0].resets, 4);
assert.equal(returnedAfterNoImproveRetry.completedHistory[0].replay.resets, 4);
assert.equal(returnedAfterNoImproveRetry.lastCompletedCard.improved, false);
assert.equal(returnedAfterNoImproveRetry.lastCompletedCard.resets, 4);
assert.equal(returnedAfterNoImproveRetry.retrySession, null);

const rotateOnce = applyTransformAction(IDENTITY_TRANSFORM, "rotateCW");
const targetBeforeRotation = invertTransformLayout(sampleLayout, rotateOnce);
const transformedTarget = transformLayout(targetBeforeRotation, rotateOnce);
assert.equal(layoutsEqual(transformedTarget, sampleLayout), true);
assert.equal(findMinimumSolution(sampleLayout, targetBeforeRotation).moves, 1);

const solvedByCardAction = transformTarget(
  {
    initialBoard: sampleLayout,
    board: sampleLayout,
    target: targetBeforeRotation,
    targetTransform: IDENTITY_TRANSFORM,
    starTargets: oneMoveStarTargets,
    selectedPieceId: null,
    legalDestinations: [],
    moves: 0,
    resets: 0,
    optimalMoves: 1,
    currentCardNumber: 3,
    completedCards: 2,
    currentCardResult: null,
    lastCompletedCard: null,
    completedHistory: [],
    actions: [],
    moveLog: [],
    history: [],
    status: "Lista",
    solved: false
  },
  "rotateCW"
);
const advancedCardActionState = advanceToNextCard(solvedByCardAction, () => 0.37);
const cardActionReplay = advancedCardActionState.completedHistory[0].replay;
const cardActionReplayResult = replayCard(cardActionReplay);
assert.equal(solvedByCardAction.solved, true);
assert.deepEqual(solvedByCardAction.actions, [
  {
    type: "rotateCW",
    moveNumber: 1
  }
]);
assert.equal(cardActionReplayResult.verified, true);
assert.equal(cardActionReplayResult.solved, true);
assert.equal(cardActionReplayResult.transformMatches, true);
assert.deepEqual(cardActionReplayResult.targetLayout, sampleLayout);

for (let index = 0; index < 8; index += 1) {
  const deal = createRandomDeal(() => (index * 0.173 + 0.31) % 1);
  const layout = createRandomLayout(() => (index * 0.219 + 0.13) % 1);
  assert.notEqual(layout.knight, 4);
  assert.equal(validateLayout(deal.board), true);
  assert.equal(validateLayout(deal.target), true);
  assert.notEqual(deal.board.knight, 4);
  assert.notEqual(deal.target.knight, 4);
  assert.equal(findMinimumSolution(deal.board, deal.target).moves, deal.optimalMoves);
  assert.deepEqual(deal.starTargets, {
    three: deal.optimalMoves,
    two: deal.optimalMoves + 2,
    one: deal.optimalMoves + 4
  });
  assert.ok(deal.optimalMoves >= 1 && deal.optimalMoves <= 12);
}

console.log("All game rule tests passed.");

function createFakeStorage() {
  const entries = new Map();

  return {
    getItem(key) {
      return entries.has(key) ? entries.get(key) : null;
    },

    setItem(key, value) {
      entries.set(key, String(value));
    },

    has(key) {
      return entries.has(key);
    }
  };
}
