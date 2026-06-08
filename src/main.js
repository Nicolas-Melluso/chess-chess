import {
  advanceToNextCard,
  createGameState,
  currentTargetLayout,
  finishRun,
  resetGame,
  retryCompletedCard,
  selectCell,
  transformTarget,
  undo
} from "./game/state.js?exploration-v1";
import {
  DAILY_CHALLENGE_TYPE,
  WEEKLY_CHALLENGE_TYPE,
  getDailyChallengesForMonth,
  getDailyMonthKey,
  getDefaultDailyId,
  getDefaultWeeklyId,
  getNextDailyMonthKey,
  getPreviousDailyMonthKey,
  isDailyChallengeAvailable
} from "./game/modes/daily.js";
import { MODE_IDS } from "./game/modes/registry.js?exploration-v1";
import { TIME_ATTACK_DURATIONS } from "./game/modes/timeAttack.js";
import { TOWER_LEVELS } from "./game/modes/tower.js";
import {
  completeExplorationChest,
  createExplorationState,
  getChestAt,
  getChestById,
  moveExplorer,
  moveExplorerTo,
  startExplorationChestAttempt
} from "./game/exploration.js";
import {
  getNextDailyChallengeToPlay,
  getNextTowerLevelId,
  getNextTowerLevelToPlay,
  getNextWeeklyChallengeToPlay,
  getDailyChallengeResult,
  isTowerLevelUnlocked,
  loadProgress,
  recordDailyChallengeResult,
  recordInfiniteRunResult,
  recordTimeAttackRunResult,
  recordTowerLevelResult,
  resolveTowerLevelId,
  saveProgress
} from "./game/progress.js";
import { createGameSeed } from "./game/seededRandom.js";
import { createSoundEngine } from "./audio/sound.js";
import { renderHome } from "./ui/home.js?exploration-v1";
import { renderGame } from "./ui/render.js?exploration-v1";

const root = document.querySelector("#app");
const CARD_DEAL_DURATION_MS = 1500;
const CARD_ADVANCE_FEEDBACK_DELAY_MS = 90;
const RUN_COMPLETE_SETTLE_MS = 520;
const TARGET_CARD_ACTION_DURATION_MS = 420;
const RUNTIME_TICK_MS = 250;
const EXPLORATION_MODE_ID = MODE_IDS.EXPLORATION ?? "exploration";
let screen = "home";
let homeView = "modes";
let selectedModeId = MODE_IDS.INFINITE;
let seedDraft = createGameSeed();
let progressState = loadProgress();
let modeOptionsDraft = createDefaultModeOptions(progressState);
let explorationState = createExplorationState(createGameSeed());
let gameState = null;
let cardAdvanceTimer = null;
let cardAnimationTimer = null;
let targetCardAnimationTimer = null;
let runtimeTimer = null;
let activeTargetCard = null;
let transitionPhase = "idle";
let cardTransition = null;
let pendingAdvanceState = null;
let selectedReviewCardNumber = null;
let selectedReviewStepNumber = null;
const syncedExplorationRunIds = new Set();
const soundEngine = createSoundEngine();
let audioSettings = soundEngine.getSettings();

render();

root.addEventListener("input", (event) => {
  const audioVolumeInput = event.target.closest("[data-audio-volume]");

  if (audioVolumeInput) {
    audioSettings = soundEngine.setVolume(Number(audioVolumeInput.value) / 100);
    return;
  }

  const seedInput = event.target.closest("[data-seed-input]");

  if (!seedInput) {
    return;
  }

  seedDraft = seedInput.value;
});

root.addEventListener("click", (event) => {
  const audioToggleButton = event.target.closest("[data-audio-toggle]");

  if (audioToggleButton && !audioToggleButton.disabled) {
    const wasMuted = audioSettings.muted;
    audioSettings = soundEngine.toggleMuted();

    if (wasMuted) {
      soundEngine.play("ui");
    }

    render();
    return;
  }

  const menuActionButton = event.target.closest("[data-menu-action]");

  if (menuActionButton && !menuActionButton.disabled) {
    handleMenuAction(menuActionButton.dataset.menuAction, menuActionButton);
    return;
  }

  if (screen !== "game" || !gameState) {
    return;
  }

  if (refreshRuntimeState()) {
    return;
  }

  const reviewButton = event.target.closest("[data-review-card]");
  const reviewClearButton = event.target.closest("[data-review-clear]");
  const reviewRetryButton = event.target.closest("[data-review-retry]");
  const reviewStepButton = event.target.closest("[data-review-step]");
  const reviewStepPrevButton = event.target.closest("[data-review-step-prev]");
  const reviewStepNextButton = event.target.closest("[data-review-step-next]");
  const boardCell = event.target.closest("[data-play-cell]");
  const actionButton = event.target.closest("[data-action]");

  if (reviewButton) {
    soundEngine.play("select");
    selectedReviewCardNumber = Number(reviewButton.dataset.reviewCard);
    selectedReviewStepNumber = 0;
    render();
    return;
  }

  if (reviewClearButton) {
    soundEngine.play("ui");
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    render();
    return;
  }

  if (reviewStepButton && selectedReviewCardNumber) {
    soundEngine.play("select");
    selectedReviewStepNumber = Number(reviewStepButton.dataset.reviewStep);
    render();
    return;
  }

  if (reviewStepPrevButton && selectedReviewCardNumber) {
    soundEngine.play("select");
    selectedReviewStepNumber = Math.max(0, getSelectedReviewStepNumber() - 1);
    render();
    return;
  }

  if (reviewStepNextButton && selectedReviewCardNumber) {
    soundEngine.play("select");
    selectedReviewStepNumber = Math.min(
      getSelectedReviewStepCount(),
      getSelectedReviewStepNumber() + 1
    );
    render();
    return;
  }

  if (reviewRetryButton) {
    clearCardAdvance();
    soundEngine.play("reset");
    const nextState = retryCompletedCard(gameState, Number(reviewRetryButton.dataset.reviewRetry));

    if (nextState !== gameState) {
      selectedReviewCardNumber = null;
      selectedReviewStepNumber = null;
      gameState = nextState;
    }

    render();
    return;
  }

  if (boardCell && !isRunFinished(gameState)) {
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    const previousState = gameState;
    gameState = selectCell(gameState, Number(boardCell.dataset.playCell));
    playGameStateSound(previousState, gameState);
    commitGameAction();
    return;
  }

  if (!actionButton || actionButton.disabled) {
    return;
  }

  const action = actionButton.dataset.action;

  if (isRunFinished(gameState) && action !== "new") {
    return;
  }

  let targetCardAction = null;

  if (action === "rotateCW" || action === "rotateCCW" || action === "flipH" || action === "flipV") {
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    clearTargetCardAnimation();
    const previousState = gameState;
    gameState = transformTarget(gameState, action);
    playGameStateSound(previousState, gameState, "card");
    targetCardAction = action;
  }

  if (action === "undo") {
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    clearCardAdvance();
    const previousState = gameState;
    gameState = undo(gameState);
    soundEngine.play(gameState === previousState ? "invalid" : "undo");
  }

  if (action === "reset") {
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    clearCardAdvance();
    const previousState = gameState;
    gameState = resetGame(gameState);
    soundEngine.play(gameState === previousState ? "invalid" : "reset");
  }

  if (action === "finish") {
    if (gameState.modeId !== MODE_IDS.INFINITE) {
      return;
    }

    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    clearCardAdvance();
    gameState = finishRun(gameState, "Run finalizada");
    syncProgressFromCompletedRun(gameState);
    soundEngine.play("finish");
    render();
    return;
  }

  if (action === "new") {
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    clearCardAdvance();
    startModeRun(gameState.modeId ?? selectedModeId, gameState.modeOptions ?? getSelectedModeOptions(), {
      keepScreen: true,
      renewSeed: isSeedEditableMode(gameState.modeId)
    });
    return;
  }

  commitGameAction(targetCardAction);
});

window.addEventListener("keydown", (event) => {
  if (screen !== "home" || homeView !== "exploration") {
    return;
  }

  const direction = {
    ArrowUp: "up",
    ArrowRight: "right",
    ArrowDown: "down",
    ArrowLeft: "left"
  }[event.key];

  if (!direction) {
    return;
  }

  event.preventDefault();
  const previousState = explorationState;
  explorationState = moveExplorer(explorationState, direction);
  soundEngine.play(explorationState === previousState ? "invalid" : "move");
  render();
});

function render() {
  if (screen === "home") {
    renderHome(root, {
      seed: seedDraft,
      selectedModeId,
      homeView,
      modeOptions: modeOptionsDraft,
      progress: progressState,
      hasActiveRun: Boolean(gameState),
      activeRun: gameState?.run,
      explorationState,
      audioSettings
    });
    scrollSelectedTowerLevelIntoView();
    syncRuntimeTimer();
    return;
  }

  renderGame(root, gameState, {
    cardTransition,
    selectedReviewCardNumber,
    selectedReviewStepNumber,
    progress: progressState,
    transitionPhase,
    audioSettings
  });
  syncRuntimeTimer();
}

function getSelectedReviewStepNumber() {
  return Math.max(0, Number(selectedReviewStepNumber ?? 0));
}

function getSelectedReviewStepCount() {
  const card = (gameState?.completedHistory ?? []).find(
    (completedCard) => completedCard.cardNumber === selectedReviewCardNumber
  );

  return Math.max(
    0,
    Number(card?.replay?.actions?.length ?? card?.actions?.length ?? card?.moveLog?.length ?? 0)
  );
}

function scrollSelectedTowerLevelIntoView() {
  if (homeView !== "tower") {
    return;
  }

  window.requestAnimationFrame(() => {
    const towerMap = root.querySelector(".tower-map-shell");
    const activeLevel = root.querySelector(".tower-floor--active");

    if (!towerMap || !activeLevel) {
      return;
    }

    towerMap.scrollTop = Math.max(
      0,
      activeLevel.offsetTop - towerMap.clientHeight / 2 + activeLevel.clientHeight / 2
    );
  });
}

function handleMenuAction(action, button = null) {
  if (!isStartMenuAction(action)) {
    soundEngine.play("ui");
  }

  if (action === "home") {
    clearCardAdvance();
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    selectedModeId = gameState?.modeId ?? selectedModeId;
    homeView = "modes";
    screen = "home";
    render();
    return;
  }

  if (action === "resume-run") {
    if (!gameState) {
      return;
    }

    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    selectedModeId = gameState.modeId ?? selectedModeId;
    screen = "game";
    render();
    return;
  }

  if (action === "select-mode") {
    selectedModeId = button?.dataset.mode ?? MODE_IDS.INFINITE;
    homeView = "modes";
    render();
    return;
  }

  if (action === "open-tower") {
    selectedModeId = MODE_IDS.TOWER;
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    screen = "home";
    homeView = "tower";
    render();
    return;
  }

  if (action === "close-tower") {
    homeView = "modes";
    render();
    return;
  }

  if (action === "open-daily") {
    selectedModeId = MODE_IDS.DAILY;
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    screen = "home";
    homeView = "daily";
    render();
    return;
  }

  if (action === "close-daily") {
    homeView = "modes";
    render();
    return;
  }

  if (action === "open-records") {
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    screen = "home";
    homeView = "records";
    render();
    return;
  }

  if (action === "close-records") {
    homeView = "modes";
    render();
    return;
  }

  if (action === "open-collection") {
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    screen = "home";
    homeView = "collection";
    render();
    return;
  }

  if (action === "close-collection") {
    homeView = "modes";
    render();
    return;
  }

  if (action === "open-exploration") {
    selectedModeId = EXPLORATION_MODE_ID;
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    screen = "home";
    homeView = "exploration";
    render();
    return;
  }

  if (action === "close-exploration") {
    homeView = "modes";
    render();
    return;
  }

  if (action === "return-exploration") {
    selectedModeId = EXPLORATION_MODE_ID;
    selectedReviewCardNumber = null;
    selectedReviewStepNumber = null;
    if (gameState?.modeId === EXPLORATION_MODE_ID) {
      gameState = null;
    }
    screen = "home";
    homeView = "exploration";
    render();
    return;
  }

  if (action === "new-exploration") {
    explorationState = createExplorationState(createGameSeed());
    if (gameState?.modeId === EXPLORATION_MODE_ID) {
      gameState = null;
    }
    selectedModeId = EXPLORATION_MODE_ID;
    homeView = "exploration";
    screen = "home";
    render();
    return;
  }

  if (action === "move-explorer") {
    const previousState = explorationState;
    explorationState = moveExplorer(explorationState, button?.dataset.direction);
    soundEngine.play(explorationState === previousState ? "invalid" : "move");
    render();
    return;
  }

  if (action === "move-explorer-to") {
    const previousState = explorationState;
    explorationState = moveExplorerTo(explorationState, {
      x: Number(button?.dataset.x),
      y: Number(button?.dataset.y)
    });
    soundEngine.play(explorationState === previousState ? "invalid" : "move");
    render();
    return;
  }

  if (action === "open-exploration-chest") {
    const chest = getChestAt(explorationState, explorationState.player);

    if (!chest || chest.opened || explorationState.gameOver) {
      soundEngine.play("invalid");
      render();
      return;
    }

    explorationState = startExplorationChestAttempt(explorationState, chest.id);
    const activeChest = getChestById(explorationState, chest.id) ?? chest;

    startModeRun(EXPLORATION_MODE_ID, {
      mapSeed: explorationState.seed,
      chestId: activeChest.id,
      attempt: activeChest.attempts ?? 1
    });
    return;
  }

  if (action === "random-seed") {
    seedDraft = createGameSeed();
    render();
    return;
  }

  if (action === "select-time-attack-duration") {
    modeOptionsDraft = {
      ...modeOptionsDraft,
      [MODE_IDS.TIME_ATTACK]: {
        durationSeconds: Number(button?.dataset.duration) || TIME_ATTACK_DURATIONS[0].seconds
      }
    };
    render();
    return;
  }

  if (action === "select-daily") {
    const dailyId = button?.dataset.dailyId ?? getDefaultDailyId();

    modeOptionsDraft = {
      ...modeOptionsDraft,
      [MODE_IDS.DAILY]: {
        ...(modeOptionsDraft[MODE_IDS.DAILY] ?? {}),
        challengeType: DAILY_CHALLENGE_TYPE,
        dailyId,
        dailyMonth: getDailyMonthKey(dailyId)
      }
    };
    render();
    return;
  }

  if (action === "select-weekly") {
    modeOptionsDraft = {
      ...modeOptionsDraft,
      [MODE_IDS.DAILY]: {
        ...(modeOptionsDraft[MODE_IDS.DAILY] ?? {}),
        challengeType: WEEKLY_CHALLENGE_TYPE,
        weeklyId: button?.dataset.weeklyId ?? getDefaultWeeklyId()
      }
    };
    render();
    return;
  }

  if (action === "daily-prev-month" || action === "daily-next-month") {
    const currentOptions = modeOptionsDraft[MODE_IDS.DAILY] ?? {};
    const currentMonth = currentOptions.dailyMonth ?? getDailyMonthKey(currentOptions.dailyId);
    const dailyMonth = action === "daily-prev-month"
      ? getPreviousDailyMonthKey(currentMonth)
      : getNextDailyMonthKey(currentMonth);
    const dailyId = resolveDailyIdForMonth(dailyMonth, currentOptions.dailyId);

    modeOptionsDraft = {
      ...modeOptionsDraft,
      [MODE_IDS.DAILY]: {
        ...currentOptions,
        dailyId,
        dailyMonth
      }
    };
    render();
    return;
  }

  if (action === "select-tower-level") {
    const requestedLevelId = button?.dataset.levelId ?? TOWER_LEVELS[0].id;

    if (!isTowerLevelUnlocked(progressState, requestedLevelId)) {
      return;
    }

    modeOptionsDraft = {
      ...modeOptionsDraft,
      [MODE_IDS.TOWER]: {
        levelId: requestedLevelId
      }
    };
    render();
    return;
  }

  if (action === "start-mode") {
    startModeRun(selectedModeId, getSelectedModeOptions());
    return;
  }

  if (action === "start-infinite") {
    startModeRun(MODE_IDS.INFINITE, {}, {
      renewSeed: true
    });
    return;
  }

  if (action === "start-tower") {
    startModeRun(MODE_IDS.TOWER, getSelectedModeOptions(MODE_IDS.TOWER));
    return;
  }

  if (action === "restart-tutorial") {
    startModeRun(MODE_IDS.TUTORIAL, {});
    return;
  }

  if (action === "restart-time-attack") {
    startModeRun(
      MODE_IDS.TIME_ATTACK,
      gameState?.modeOptions ?? getSelectedModeOptions(MODE_IDS.TIME_ATTACK),
      {
        renewSeed: true
      }
    );
    return;
  }

  if (action === "start-next-daily") {
    startModeRun(MODE_IDS.DAILY, getSelectedModeOptions(MODE_IDS.DAILY));
    return;
  }

  if (action === "restart-daily") {
    startModeRun(
      MODE_IDS.DAILY,
      gameState?.modeOptions ?? getSelectedModeOptions(MODE_IDS.DAILY)
    );
    return;
  }

  if (action === "restart-tower-level") {
    startModeRun(
      MODE_IDS.TOWER,
      gameState?.modeOptions ?? getSelectedModeOptions(MODE_IDS.TOWER)
    );
    return;
  }

  return;
}

function startModeRun(modeId, modeOptions = {}, options = {}) {
  clearCardAdvance();
  selectedReviewCardNumber = null;
  selectedReviewStepNumber = null;
  selectedModeId = modeId;

  const resolvedModeOptions = resolveStartModeOptions(modeId, modeOptions);
  const createOptions = {
    modeId,
    modeOptions: resolvedModeOptions
  };

  if (isSeedEditableMode(modeId)) {
    seedDraft = options.renewSeed ? createGameSeed() : seedDraft.trim() || createGameSeed();
    createOptions.seed = seedDraft;
  }

  gameState = createGameState(createOptions);
  screen = "game";
  soundEngine.play("deal");
  render();
}

function commitGameAction(targetCardAction = null) {
  if (scheduleCardAdvance()) {
    return;
  }

  render();

  if (targetCardAction && !gameState.solved) {
    startTargetCardAnimation(targetCardAction);
  }
}

function scheduleCardAdvance() {
  clearCardAdvance();

  if (!gameState.solved) {
    return false;
  }

  render();
  cardAdvanceTimer = window.setTimeout(() => {
    cardAdvanceTimer = null;
    prepareCardAdvance();
  }, CARD_ADVANCE_FEEDBACK_DELAY_MS);
  return true;
}

function prepareCardAdvance() {
  const completedState = gameState;
  const nextState = advanceToNextCard(completedState);
  pendingAdvanceState = nextState;
  syncProgressFromCompletedRun(nextState);

  if (nextState.run?.status === "finished") {
    transitionPhase = "completed";
    soundEngine.play("finish");
    render();
    cardAdvanceTimer = window.setTimeout(() => {
      gameState = pendingAdvanceState ?? nextState;
      pendingAdvanceState = null;
      transitionPhase = "idle";
      cardAdvanceTimer = null;
      render();
    }, RUN_COMPLETE_SETTLE_MS);
    return true;
  }

  cardTransition = {
    incomingCardNumber: nextState.currentCardNumber,
    incomingTransform: nextState.targetTransform,
    incomingLayout: currentTargetLayout(nextState),
    outgoingCardNumber: completedState.currentCardNumber,
    outgoingLayout: currentTargetLayout(completedState)
  };
  transitionPhase = "dealing";
  soundEngine.play("deal");
  render();
  startCardDealAnimation(completeCardDeal);
}

function completeCardDeal() {
  gameState = pendingAdvanceState ?? gameState;
  pendingAdvanceState = null;
  cardTransition = null;
  transitionPhase = "idle";
  render();
}

function clearCardAdvance() {
  if (cardAdvanceTimer) {
    window.clearTimeout(cardAdvanceTimer);
    cardAdvanceTimer = null;
  }

  clearCardDealAnimation();
  clearTargetCardAnimation();
  cardTransition = null;
  pendingAdvanceState = null;
  transitionPhase = "idle";
}

function startTargetCardAnimation(action) {
  clearTargetCardAnimation();

  const targetCard = root.querySelector(".deck-stack > .board-grid--target");

  if (!targetCard || cardTransition) {
    return;
  }

  activeTargetCard = targetCard;
  activeTargetCard.style.transformOrigin = "center";
  activeTargetCard.style.willChange = "transform, filter, opacity";
  activeTargetCard.style.backfaceVisibility = "hidden";

  const startedAt = window.performance.now();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const paintFrame = (progress) => {
    const settle = easeOutBack(progress);
    const pulse = Math.sin(progress * Math.PI);
    const scale = 0.96 + 0.04 * settle + 0.025 * pulse;
    const brightness = 1 + 0.1 * pulse;

    if (action === "rotateCW" || action === "rotateCCW") {
      const startAngle = action === "rotateCW" ? -90 : 90;
      const angle = startAngle * (1 - settle);
      activeTargetCard.style.transform = `rotate(${angle}deg) scale(${scale})`;
    }

    if (action === "flipH") {
      const angle = 82 * (1 - settle);
      activeTargetCard.style.transform = `perspective(900px) rotateY(${angle}deg) scale(${scale})`;
    }

    if (action === "flipV") {
      const angle = -82 * (1 - settle);
      activeTargetCard.style.transform = `perspective(900px) rotateX(${angle}deg) scale(${scale})`;
    }

    activeTargetCard.style.filter = `brightness(${brightness}) saturate(${1 + 0.08 * pulse})`;
  };

  const tick = () => {
    const progress = clamp((window.performance.now() - startedAt) / TARGET_CARD_ACTION_DURATION_MS);
    paintFrame(progress);

    if (progress < 1 && activeTargetCard) {
      targetCardAnimationTimer = window.requestAnimationFrame(tick);
      return;
    }

    targetCardAnimationTimer = null;
    resetTargetCardAnimationStyles();
  };

  paintFrame(0);
  targetCardAnimationTimer = window.requestAnimationFrame(tick);
}

function startCardDealAnimation(onComplete = null) {
  clearCardDealAnimation();

  const incomingCard = root.querySelector(".dealt-card--incoming");
  const outgoingCard = root.querySelector(".dealt-card--outgoing");

  if (!incomingCard || !outgoingCard) {
    onComplete?.();
    return;
  }

  const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const startedAt = window.performance.now();

  const paintFrame = (progress) => {
    const lift = easeOutCubic(clamp(progress / 0.18));
    const flight = easeOutCubic(clamp((progress - 0.16) / 0.84));
    const reveal = easeOutCubic(progress);
    const fade = clamp((progress - 0.66) / 0.34);

    const outgoingX = -viewportWidth * 1.08 * flight;
    const outgoingY = -18 * lift - viewportHeight * 0.34 * flight;
    const outgoingRotation = 2 * lift - 20 * flight;
    const outgoingScale = 1 + 0.04 * lift - 0.26 * flight;

    outgoingCard.style.transform = `translate3d(${outgoingX}px, ${outgoingY}px, 0) rotate(${outgoingRotation}deg) scale(${outgoingScale})`;
    outgoingCard.style.opacity = `${1 - fade * fade}`;
    outgoingCard.style.willChange = "transform, opacity";

    const incomingOffset = 10 * (1 - reveal);
    const incomingRotation = 2 * (1 - reveal);
    const incomingScale = 0.96 + 0.04 * reveal;

    incomingCard.style.transform = `translate3d(${incomingOffset}px, ${incomingOffset}px, 0) rotate(${incomingRotation}deg) scale(${incomingScale})`;
    incomingCard.style.opacity = `${0.28 + 0.72 * reveal}`;
    incomingCard.style.willChange = "transform, opacity";
  };

  const tick = () => {
    const progress = clamp((window.performance.now() - startedAt) / CARD_DEAL_DURATION_MS);
    paintFrame(progress);

    if (progress < 1 && cardTransition) {
      cardAnimationTimer = window.requestAnimationFrame(tick);
      return;
    }

    cardAnimationTimer = null;
    onComplete?.();
  };

  paintFrame(0);
  cardAnimationTimer = window.requestAnimationFrame(tick);
}

function clearCardDealAnimation() {
  if (!cardAnimationTimer) {
    return;
  }

  window.cancelAnimationFrame(cardAnimationTimer);
  cardAnimationTimer = null;
}

function clearTargetCardAnimation() {
  if (targetCardAnimationTimer) {
    window.cancelAnimationFrame(targetCardAnimationTimer);
    targetCardAnimationTimer = null;
  }

  resetTargetCardAnimationStyles();
}

function resetTargetCardAnimationStyles() {
  if (!activeTargetCard) {
    return;
  }

  activeTargetCard.style.transform = "";
  activeTargetCard.style.filter = "";
  activeTargetCard.style.willChange = "";
  activeTargetCard.style.backfaceVisibility = "";
  activeTargetCard.style.transformOrigin = "";
  activeTargetCard = null;
}

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function easeOutCubic(value) {
  return 1 - (1 - value) ** 3;
}

function easeOutBack(value) {
  const overshoot = 1.7;
  const shifted = value - 1;
  return 1 + shifted * shifted * ((overshoot + 1) * shifted + overshoot);
}

function createDefaultModeOptions(progress = null) {
  const nextDaily = getNextDailyChallengeToPlay(progress);
  const nextWeekly = getNextWeeklyChallengeToPlay(progress);

  return {
    [MODE_IDS.TIME_ATTACK]: {
      durationSeconds: TIME_ATTACK_DURATIONS[0].seconds
    },
    [MODE_IDS.DAILY]: {
      challengeType: DAILY_CHALLENGE_TYPE,
      dailyId: nextDaily.id,
      dailyMonth: getDailyMonthKey(nextDaily.id),
      weeklyId: nextWeekly?.id ?? getDefaultWeeklyId()
    },
    [MODE_IDS.TOWER]: {
      levelId: getNextTowerLevelToPlay(progress)
    },
    [EXPLORATION_MODE_ID]: {
      mapSeed: "CC-EXPLORE"
    }
  };
}

function getSelectedModeOptions(modeId = selectedModeId) {
  return resolveStartModeOptions(modeId, modeOptionsDraft[modeId] ?? {});
}

function resolveStartModeOptions(modeId, modeOptions = {}) {
  if (modeId !== MODE_IDS.TOWER) {
    return modeOptions;
  }

  return {
    ...modeOptions,
    levelId: resolveTowerLevelId(progressState, modeOptions.levelId)
  };
}

function resolveDailyIdForMonth(monthKey, currentDailyId = null) {
  const availableMonthChallenges = getDailyChallengesForMonth(monthKey)
    .filter((challenge) => isDailyChallengeAvailable(challenge.id));
  const currentDailyInMonth = availableMonthChallenges.find(
    (challenge) => challenge.id === currentDailyId
  );

  if (currentDailyInMonth) {
    return currentDailyInMonth.id;
  }

  const pendingDailyInMonth = availableMonthChallenges.find(
    (challenge) => !getDailyChallengeResult(progressState, challenge.id)
  );

  return (
    pendingDailyInMonth ??
    availableMonthChallenges.at(-1) ??
    getNextDailyChallengeToPlay(progressState)
  ).id;
}

function isSeedEditableMode(modeId) {
  return modeId === MODE_IDS.INFINITE || modeId === MODE_IDS.TIME_ATTACK;
}

function isRunFinished(state) {
  return state?.run?.status === "finished";
}

function isStartMenuAction(action) {
  return [
    "start-mode",
    "start-infinite",
    "start-tower",
    "restart-tutorial",
    "restart-time-attack",
    "start-next-daily",
    "restart-daily",
    "restart-tower-level"
  ].includes(action);
}

function playGameStateSound(previousState, nextState, fallback = null) {
  if (!previousState || !nextState) {
    if (fallback) {
      soundEngine.play(fallback);
    }
    return;
  }

  if (nextState === previousState) {
    soundEngine.play("invalid");
    return;
  }

  if (nextState.run?.status === "finished" && previousState.run?.status !== "finished") {
    soundEngine.play("finish");
    return;
  }

  if (nextState.failed && !previousState.failed) {
    soundEngine.play("fail");
    return;
  }

  if (nextState.solved && !previousState.solved) {
    playCompletionSound(nextState);
    return;
  }

  if ((nextState.moves ?? 0) > (previousState.moves ?? 0)) {
    soundEngine.play(fallback ?? "move");
    return;
  }

  if (nextState.status === "Sin salida" && previousState.status !== "Sin salida") {
    soundEngine.play("invalid");
    return;
  }

  if (nextState.selectedPieceId && nextState.selectedPieceId !== previousState.selectedPieceId) {
    soundEngine.play("select");
    return;
  }

  if (fallback) {
    soundEngine.play(fallback);
  }
}

function playCompletionSound(state) {
  soundEngine.play(state.currentCardResult?.secretPurple ? "secret" : "complete");
}

function isTimedRunExpired(state) {
  return Boolean(
    state?.modeId === MODE_IDS.TIME_ATTACK &&
    state.run?.status !== "finished" &&
    state.run?.deadlineAt &&
    Date.now() >= state.run.deadlineAt
  );
}

function refreshRuntimeState() {
  if (!isTimedRunExpired(gameState)) {
    return false;
  }

  const stateToFinish = pendingAdvanceState ?? (
    gameState?.solved ? advanceToNextCard(gameState) : gameState
  );
  clearCardAdvance();
  gameState = finishRun(stateToFinish, "Tiempo terminado");
  syncProgressFromCompletedRun(gameState);
  soundEngine.play("finish");
  render();
  return true;
}

function syncRuntimeTimer() {
  const shouldTick =
    screen === "game" &&
    gameState?.modeId === MODE_IDS.TIME_ATTACK &&
    gameState.run?.status !== "finished";

  if (shouldTick && !runtimeTimer) {
    updateTimeAttackClock();
    runtimeTimer = window.setInterval(() => {
      if (refreshRuntimeState()) {
        return;
      }

      updateTimeAttackClock();
    }, RUNTIME_TICK_MS);
    return;
  }

  if (!shouldTick && runtimeTimer) {
    window.clearInterval(runtimeTimer);
    runtimeTimer = null;
  }
}

function updateTimeAttackClock() {
  if (gameState?.modeId !== MODE_IDS.TIME_ATTACK || gameState.run?.status === "finished") {
    return;
  }

  const panel = root.querySelector("[data-time-panel]");
  const timeNode = root.querySelector("[data-time-remaining]");
  const progressNode = root.querySelector("[data-time-progress]");

  if (!panel || !timeNode) {
    return;
  }

  const durationMs = Math.max(1, Number(gameState.run?.durationSeconds ?? 0) * 1000);
  const remainingMs = Math.max(0, (gameState.run?.deadlineAt ?? Date.now()) - Date.now());
  const remainingRatio = Math.max(0, Math.min(1, remainingMs / durationMs));
  const nextText = formatRuntimeClock(remainingMs);

  if (timeNode.textContent !== nextText) {
    timeNode.textContent = nextText;
  }

  panel.classList.toggle("mode-info--time-warning", remainingMs <= 30000 && remainingMs > 10000);
  panel.classList.toggle("mode-info--time-danger", remainingMs <= 10000);

  if (progressNode) {
    progressNode.style.transform = `scaleX(${remainingRatio})`;
  }
}

function formatRuntimeClock(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function syncProgressFromCompletedRun(state) {
  if (state?.run?.status !== "finished") {
    return;
  }

  const completedCard = state.completedHistory?.at(-1);

  if (state.modeId === MODE_IDS.INFINITE) {
    const nextProgress = recordInfiniteRunResult(
      progressState,
      state.run,
      state.run.finishedAt
    );

    progressState = saveProgress(nextProgress);
    return;
  }

  if (state.modeId === MODE_IDS.TIME_ATTACK) {
    const nextProgress = recordTimeAttackRunResult(
      progressState,
      state.run,
      state.run.finishedAt
    );

    progressState = saveProgress(nextProgress);
    return;
  }

  if (state.modeId === MODE_IDS.DAILY) {
    const nextProgress = recordDailyChallengeResult(
      progressState,
      completedCard,
      state.run.finishedAt,
      state.run.startedAt,
      state.run
    );

    progressState = saveProgress(nextProgress);
    const nextDaily = getNextDailyChallengeToPlay(progressState);
    const nextWeekly = getNextWeeklyChallengeToPlay(progressState);
    const completedType = state.run?.challengeType ?? DAILY_CHALLENGE_TYPE;

    modeOptionsDraft = {
      ...modeOptionsDraft,
      [MODE_IDS.DAILY]: {
        challengeType: completedType,
        dailyId: nextDaily.id,
        dailyMonth: getDailyMonthKey(nextDaily.id),
        weeklyId: nextWeekly?.id ?? getDefaultWeeklyId()
      }
    };
    return;
  }

  if (state.modeId === EXPLORATION_MODE_ID) {
    const runId = state.run?.id;

    if (runId && syncedExplorationRunIds.has(runId)) {
      return;
    }

    if (runId) {
      syncedExplorationRunIds.add(runId);
    }

    explorationState = completeExplorationChest(explorationState, completedCard);
    return;
  }

  if (state.modeId !== MODE_IDS.TOWER) {
    return;
  }

  const nextProgress = recordTowerLevelResult(
    progressState,
    completedCard,
    state.run.finishedAt
  );

  progressState = saveProgress(nextProgress);

  const nextLevelId = getNextTowerLevelId(completedCard?.modeOptions?.levelId);

  if (nextLevelId && isTowerLevelUnlocked(progressState, nextLevelId)) {
    modeOptionsDraft = {
      ...modeOptionsDraft,
      [MODE_IDS.TOWER]: {
        levelId: nextLevelId
      }
    };
  }
}
