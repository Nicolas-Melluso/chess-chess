import { MODE_IDS } from "../game/modes/registry.js";
import {
  DAILY_CHALLENGE_TYPE,
  DAILY_CHALLENGES,
  WEEKLY_CHALLENGE_TYPE,
  WEEKLY_CHALLENGES,
  getDailyChallenge,
  getDailyChallengesForMonth,
  getDailyMonthKey,
  getDailyMonths,
  getWeeklyChallenge,
  isDailyChallengeAvailable,
  isWeeklyChallengeAvailable,
  normalizeDailyOptions
} from "../game/modes/daily.js";
import {
  TIME_ATTACK_DURATIONS,
  getTimeAttackDuration
} from "../game/modes/timeAttack.js";
import { TOWER_LEVELS, getTowerLevel, getTowerMaxStars } from "../game/modes/tower.js";
import { TUTORIAL_LESSONS } from "../game/modes/tutorial.js";
import {
  getChestAt,
  getExplorationStats,
  getExplorationViewport
} from "../game/exploration.js";
import { getAchievementStates, getAchievementStats } from "../game/achievements.js";
import {
  COLLECTION_CATEGORIES,
  getCollectionStates,
  getCollectionStats
} from "../game/collections.js";
import {
  getDailyChallengeResult,
  getDailyCompletedCount,
  getDailyStreakStats,
  getDailyTotalStars,
  getInfiniteSummary,
  getNextDailyChallengeToPlay,
  getNextWeeklyChallengeToPlay,
  getTimeAttackRecords,
  getTowerLevelResult,
  getTowerTotalStars,
  getWeeklyChallengeResult,
  getWeeklyCompletedCount,
  getWeeklyTotalStars,
  isTowerLevelUnlocked,
  resolveTowerLevelId
} from "../game/progress.js";
import { renderAudioControl } from "./audioControls.js";
import { icon } from "./icons.js";
import { renderPieceSprite } from "./pieceSprites.js";

export const HOME_VARIANTS = [
  { id: "hybrid", label: "Hibrido" }
];

const EXPLORATION_MODE_ID = MODE_IDS.EXPLORATION ?? "exploration";

const MODE_ITEMS = [
  {
    id: MODE_IDS.TUTORIAL,
    title: "Tutorial",
    status: "Guiado",
    icon: "tutorial",
    enabled: true,
    startLabel: "Empezar tutorial"
  },
  {
    id: MODE_IDS.INFINITE,
    title: "Infinito",
    status: "Libre",
    icon: "infinite",
    enabled: true,
    startLabel: "Nueva partida infinita"
  },
  {
    id: MODE_IDS.TIME_ATTACK,
    title: "Contra reloj",
    status: "2 / 5 / 10",
    icon: "clock",
    enabled: true,
    startLabel: "Nueva contra reloj"
  },
  {
    id: MODE_IDS.DAILY,
    title: "Daily",
    status: "Archivo anual",
    icon: "calendar",
    enabled: true,
    startLabel: "Jugar daily"
  },
  {
    id: MODE_IDS.TOWER,
    title: "Torre",
    status: "Camino ascendente",
    icon: "map",
    enabled: true,
    startLabel: "Subir torre"
  },
  {
    id: EXPLORATION_MODE_ID,
    title: "Exploracion",
    status: "Mapa procedural",
    icon: "compass",
    enabled: true,
    startLabel: "Explorar mapa"
  },
  { id: "story", title: "Historia", status: "Proximo", icon: "story", enabled: false },
  { id: "duel", title: "1v1", status: "Proximo", icon: "duel", enabled: false }
];

export function renderHome(root, options = {}) {
  const seed = options.seed ?? "";
  const selectedModeId = options.selectedModeId ?? MODE_IDS.INFINITE;
  const selectedMode = getModeItem(selectedModeId);
  const modeOptions = options.modeOptions ?? {};
  const progress = options.progress ?? null;
  const hasActiveRun = Boolean(options.hasActiveRun);
  const activeRun = options.activeRun ?? null;
  const homeView = options.homeView ?? "modes";
  const audioSettings = options.audioSettings ?? {};
  const homeVariant = normalizeHomeVariant(options.homeVariant);

  if (homeView === "tower") {
    renderTowerScreen(root, {
      modeOptions,
      progress,
      hasActiveRun,
      activeRun,
      audioSettings
    });
    return;
  }

  if (homeView === "daily") {
    renderDailyScreen(root, {
      modeOptions,
      progress,
      hasActiveRun,
      activeRun,
      audioSettings
    });
    return;
  }

  if (homeView === "records") {
    renderRecordsScreen(root, {
      progress,
      hasActiveRun,
      activeRun,
      audioSettings
    });
    return;
  }

  if (homeView === "collection") {
    renderCollectionScreen(root, {
      progress,
      hasActiveRun,
      activeRun,
      audioSettings
    });
    return;
  }

  if (homeView === "exploration") {
    renderExplorationScreen(root, {
      explorationState: options.explorationState,
      hasActiveRun,
      activeRun,
      audioSettings
    });
    return;
  }

  const primaryAction = selectedModeId === MODE_IDS.TOWER
    ? "open-tower"
    : selectedModeId === MODE_IDS.DAILY
      ? "open-daily"
      : selectedModeId === EXPLORATION_MODE_ID
        ? "open-exploration"
        : "start-mode";
  const primaryStartLabel = getPrimaryStartLabel(selectedMode, selectedModeId, modeOptions);
  const context = {
    seed,
    selectedModeId,
    selectedMode,
    modeOptions,
    progress,
    hasActiveRun,
    activeRun,
    audioSettings,
    homeVariant,
    primaryAction,
    primaryStartLabel
  };

  root.innerHTML = `
    <main class="app-shell home-shell home-shell--${homeVariant}">
      <header class="home-top">
        <div class="brand-lockup">
          <span class="brand-mark">3x3</span>
          <h1>Chess Chess</h1>
        </div>
        <div class="top-actions home-top-actions">
          <button class="home-secondary-button" data-menu-action="open-records" type="button">
            ${icon("trophy")}
            <span>Records</span>
          </button>
          <button class="home-secondary-button" data-menu-action="open-collection" type="button">
            ${icon("collection")}
            <span>Coleccion</span>
          </button>
          <button class="home-secondary-button" data-menu-action="open-options" type="button" disabled>
            ${icon("settings")}
            <span>Opciones</span>
          </button>
          ${renderAudioControl(audioSettings)}
        </div>
      </header>

      ${renderHybridHome(context)}
    </main>
  `;
}

function renderHybridHome(context) {
  const { selectedMode, selectedModeId, progress, modeOptions, seed } = context;

  return `
    <section class="home-lab-layout home-hybrid-layout" aria-label="Menu principal">
      <section class="home-hybrid-hero">
        <div class="home-hybrid-hero__copy">
          <strong>${selectedMode.title}</strong>
          <small>${getModeStatus(selectedMode, progress)}</small>
        </div>
        ${renderMenuPreviewBoard(selectedMode, modeOptions)}
        ${renderHomeActionStack(context)}
      </section>
      <section class="home-hybrid-panel">
        ${renderSelectedModePanel(selectedModeId, seed, modeOptions, progress)}
        <nav class="home-hybrid-tabs" aria-label="Modos">
          ${MODE_ITEMS.map((mode) => renderAppModeButton(mode, selectedModeId, progress)).join("")}
        </nav>
      </section>
    </section>
  `;
}

function renderHomeActionStack(context) {
  const { hasActiveRun, activeRun, primaryAction, primaryStartLabel } = context;

  return `
    <div class="home-action-stack ${hasActiveRun ? "home-action-stack--has-run" : ""}">
      ${hasActiveRun ? renderResumeRun(activeRun, true) : ""}
      <button
        class="home-play-button ${hasActiveRun ? "home-play-button--secondary" : ""}"
        data-menu-action="${primaryAction}"
        type="button"
        aria-label="${primaryStartLabel}"
      >
        ${icon("play")}
        <span>${primaryStartLabel}</span>
      </button>
    </div>
  `;
}

function renderAppModeButton(mode, selectedModeId, progress = null) {
  const isSelected = mode.id === selectedModeId;

  return `
    <button
      class="home-app-tab ${isSelected ? "home-app-tab--active" : ""} ${mode.enabled ? "" : "home-app-tab--locked"}"
      data-mode="${mode.id}"
      type="button"
      ${mode.enabled ? 'data-menu-action="select-mode"' : "disabled"}
      aria-label="${mode.enabled ? `Seleccionar ${mode.title}` : mode.title}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      ${icon(mode.icon)}
      <span>${mode.title}</span>
    </button>
  `;
}

function renderMenuPreviewBoard(selectedMode, modeOptions = {}) {
  if (selectedMode.id === MODE_IDS.TUTORIAL) {
    return renderTutorialMenuPreview(selectedMode);
  }

  if (selectedMode.id === MODE_IDS.INFINITE) {
    return renderInfiniteMenuPreview(selectedMode);
  }

  if (selectedMode.id === MODE_IDS.TIME_ATTACK) {
    return renderTimeAttackMenuPreview(selectedMode, modeOptions[MODE_IDS.TIME_ATTACK]);
  }

  if (selectedMode.id === MODE_IDS.DAILY) {
    return renderDailyMenuPreview(selectedMode);
  }

  if (selectedMode.id === MODE_IDS.TOWER) {
    return renderTowerMenuPreview(selectedMode);
  }

  if (selectedMode.id === EXPLORATION_MODE_ID) {
    return renderExplorationMenuPreview(selectedMode);
  }

  const previewLayout = {
    rook: 0,
    knight: 2,
    queen: 4,
    bishop: 6,
    king: 8
  };

  return `
    <div class="menu-preview-card">
      <div class="menu-preview-board" aria-hidden="true">
        ${Array.from({ length: 9 }, (_, cellIndex) => {
          const pieceId = Object.keys(previewLayout).find((id) => previewLayout[id] === cellIndex);
          const row = Math.floor(cellIndex / 3);
          const column = cellIndex % 3;
          const tone = (row + column) % 2 === 0 ? "light" : "dark";

          return `
            <span class="menu-preview-cell menu-preview-cell--${tone}">
              ${pieceId ? renderPieceSprite(pieceId, { compact: true }) : ""}
            </span>
          `;
        }).join("")}
      </div>
      <div class="menu-preview-caption">
        <span>${icon(selectedMode.icon)}</span>
        <strong>${selectedMode.title}</strong>
      </div>
    </div>
  `;
}

function renderTowerMenuPreview(selectedMode) {
  const floors = TOWER_LEVELS
    .slice(0, Math.min(TOWER_LEVELS.length, 8))
    .map((level, index) => ({
      number: index + 1,
      side: index % 2 === 0 ? "left" : "right",
      state: index === 0 ? "completed" : index === 1 ? "active" : "locked"
    }))
    .reverse();

  return `
    <div class="menu-preview-card menu-preview-card--tower">
      <div class="tower-menu-preview" aria-hidden="true">
        <span class="tower-menu-preview__glow"></span>
        <span class="tower-menu-preview__spire"></span>
        <span class="tower-menu-preview__shaft"></span>
        <span class="tower-menu-preview__climber">${icon("play")}</span>
        <div class="tower-menu-preview__floors">
          ${floors.map((floor) => `
            <span class="tower-menu-preview__floor tower-menu-preview__floor--${floor.side} tower-menu-preview__floor--${floor.state}">
              <strong>${floor.number}</strong>
              <small>${floor.state === "locked" ? icon("lock") : "&#9733;".repeat(floor.state === "completed" ? 3 : 1)}</small>
            </span>
          `).join("")}
        </div>
        <span class="tower-menu-preview__base"></span>
      </div>
      <div class="menu-preview-caption">
        <span>${icon(selectedMode.icon)}</span>
        <strong>${selectedMode.title}</strong>
      </div>
    </div>
  `;
}

function renderExplorationMenuPreview(selectedMode) {
  const tiles = [
    "fog", "grass", "fog",
    "stone", "player", "chest",
    "fog", "ruin", "grass"
  ];

  return `
    <div class="menu-preview-card menu-preview-card--exploration">
      <div class="exploration-menu-preview" aria-hidden="true">
        ${tiles.map((tile, index) => `
          <span class="exploration-menu-tile exploration-menu-tile--${tile}">
            ${tile === "player" ? icon("pawn") : tile === "chest" ? icon("chest") : ""}
            ${tile === "fog" ? "<i></i>" : ""}
          </span>
        `).join("")}
        <span class="exploration-menu-route exploration-menu-route--one"></span>
        <span class="exploration-menu-route exploration-menu-route--two"></span>
      </div>
      <div class="menu-preview-caption">
        <span>${icon(selectedMode.icon)}</span>
        <strong>${selectedMode.title}</strong>
      </div>
    </div>
  `;
}

function renderDailyMenuPreview(selectedMode) {
  const dayCells = Array.from({ length: 21 }, (_, index) => index + 1);

  return `
    <div class="menu-preview-card menu-preview-card--daily">
      <div class="daily-preview-calendar" aria-hidden="true">
        <div class="daily-preview-calendar__top">
          <span>${icon("calendar")}</span>
          <strong>Junio</strong>
        </div>
        <div class="daily-preview-weekdays">
          <span>L</span>
          <span>M</span>
          <span>X</span>
          <span>J</span>
          <span>V</span>
          <span>S</span>
          <span>D</span>
        </div>
        <div class="daily-preview-days">
          ${dayCells.map((day) => `
            <span class="${day === 7 ? "daily-preview-day--active" : ""} ${day < 7 ? "daily-preview-day--done" : ""}">
              ${day}
            </span>
          `).join("")}
        </div>
        <div class="daily-preview-streak">
          <span class="daily-preview-flame" aria-hidden="true"></span>
          <strong>7</strong>
        </div>
      </div>
      <div class="menu-preview-caption">
        <span>${icon(selectedMode.icon)}</span>
        <strong>${selectedMode.title}</strong>
      </div>
    </div>
  `;
}

function renderTimeAttackMenuPreview(selectedMode, options = {}) {
  const selectedDuration = getTimeAttackDuration(options?.durationSeconds);
  const previewCycleSeconds = getTimePreviewCycleSeconds(selectedDuration.seconds);

  return `
    <div class="menu-preview-card menu-preview-card--time">
      <div
        class="time-preview-stage time-preview-stage--${selectedDuration.seconds}"
        style="--time-preview-cycle: ${previewCycleSeconds}s"
        aria-hidden="true"
      >
        ${renderMenuPreviewBoardCells({
          rook: 0,
          knight: 2,
          queen: 4,
          bishop: 6,
          king: 8
        })}
        <div class="time-preview-clock">
          <span class="time-preview-clock__ring"></span>
          <span class="time-preview-clock__face">
            ${icon("clock")}
            <strong>${formatPreviewClock(selectedDuration.seconds)}</strong>
          </span>
          <span class="time-preview-clock__hand"></span>
        </div>
        <div class="time-preview-durations" aria-hidden="true">
          ${TIME_ATTACK_DURATIONS.map((duration) => `
            <span class="${duration.seconds === selectedDuration.seconds ? "time-preview-duration--active" : ""}">
              ${Math.round(duration.seconds / 60)}
            </span>
          `).join("")}
        </div>
      </div>
      <div class="menu-preview-caption">
        <span>${icon(selectedMode.icon)}</span>
        <strong>${selectedMode.title}</strong>
      </div>
    </div>
  `;
}

function getTimePreviewCycleSeconds(durationSeconds) {
  if (durationSeconds >= 600) {
    return 6.2;
  }

  if (durationSeconds >= 300) {
    return 4.8;
  }

  return 3.4;
}

function formatPreviewClock(durationSeconds) {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function renderInfiniteMenuPreview(selectedMode) {
  const layers = [
    {
      className: "infinite-preview-card--front",
      layout: {
        rook: 0,
        knight: 2,
        queen: 4,
        bishop: 6,
        king: 8
      }
    },
    {
      className: "infinite-preview-card--middle",
      layout: {
        rook: 2,
        knight: 4,
        queen: 6,
        bishop: 8,
        king: 0
      }
    },
    {
      className: "infinite-preview-card--back",
      layout: {
        rook: 6,
        knight: 0,
        queen: 8,
        bishop: 2,
        king: 4
      }
    }
  ];

  return `
    <div class="menu-preview-card menu-preview-card--infinite">
      <div class="infinite-preview-stack" aria-hidden="true">
        ${layers.map((layer) => `
          <div class="infinite-preview-card ${layer.className}">
            ${renderMenuPreviewBoardCells(layer.layout)}
          </div>
        `).join("")}
      </div>
      <div class="menu-preview-caption">
        <span>${icon(selectedMode.icon)}</span>
        <strong>${selectedMode.title}</strong>
      </div>
    </div>
  `;
}

function renderTutorialMenuPreview(selectedMode) {
  return `
    <div class="menu-preview-card menu-preview-card--tutorial">
      <div class="menu-preview-board menu-preview-board--tutorial" aria-hidden="true">
        ${Array.from({ length: 9 }, (_, cellIndex) => {
          const row = Math.floor(cellIndex / 3);
          const column = cellIndex % 3;
          const tone = (row + column) % 2 === 0 ? "light" : "dark";

          return `<span class="menu-preview-cell menu-preview-cell--${tone}"></span>`;
        }).join("")}
        <span class="tutorial-preview-marker tutorial-preview-marker--knight"></span>
        <span class="tutorial-preview-marker tutorial-preview-marker--queen"></span>
        <span class="tutorial-preview-cue tutorial-preview-cue--rotate">${icon("rotateCW")}</span>
        <span class="tutorial-preview-cue tutorial-preview-cue--flip">${icon("flipH")}</span>
        <span class="tutorial-preview-piece tutorial-preview-piece--rook">
          ${renderPieceSprite("rook", { compact: true })}
        </span>
        <span class="tutorial-preview-piece tutorial-preview-piece--bishop">
          ${renderPieceSprite("bishop", { compact: true })}
        </span>
        <span class="tutorial-preview-piece tutorial-preview-piece--king">
          ${renderPieceSprite("king", { compact: true })}
        </span>
        <span class="tutorial-preview-piece tutorial-preview-piece--knight">
          ${renderPieceSprite("knight", { compact: true })}
        </span>
        <span class="tutorial-preview-piece tutorial-preview-piece--queen">
          ${renderPieceSprite("queen", { compact: true })}
        </span>
      </div>
      <div class="menu-preview-caption">
        <span>${icon(selectedMode.icon)}</span>
        <strong>${selectedMode.title}</strong>
      </div>
    </div>
  `;
}

function renderMenuPreviewBoardCells(layout) {
  return `
    <div class="menu-preview-board">
      ${Array.from({ length: 9 }, (_, cellIndex) => {
        const pieceId = Object.keys(layout).find((id) => layout[id] === cellIndex);
        const row = Math.floor(cellIndex / 3);
        const column = cellIndex % 3;
        const tone = (row + column) % 2 === 0 ? "light" : "dark";

        return `
          <span class="menu-preview-cell menu-preview-cell--${tone}">
            ${pieceId ? renderPieceSprite(pieceId, { compact: true }) : ""}
          </span>
        `;
      }).join("")}
    </div>
  `;
}

function normalizeHomeVariant(variant) {
  return HOME_VARIANTS.some((item) => item.id === variant)
    ? variant
    : HOME_VARIANTS[0].id;
}

function renderSelectedModePanel(modeId, seed, modeOptions, progress) {
  if (modeId === MODE_IDS.TIME_ATTACK) {
    return renderTimeAttackPanel(seed, modeOptions[MODE_IDS.TIME_ATTACK]);
  }

  if (modeId === MODE_IDS.DAILY) {
    return renderDailyPreviewPanel(modeOptions[MODE_IDS.DAILY], progress);
  }

  if (modeId === MODE_IDS.TOWER) {
    return renderTowerPanel(modeOptions[MODE_IDS.TOWER], progress);
  }

  if (modeId === MODE_IDS.TUTORIAL) {
    return renderTutorialPanel();
  }

  if (modeId === EXPLORATION_MODE_ID) {
    return renderExplorationPanel();
  }

  return renderInfinitePanel(seed, progress);
}

function getPrimaryStartLabel(selectedMode, selectedModeId, modeOptions = {}) {
  if (selectedModeId !== MODE_IDS.DAILY) {
    return selectedMode.startLabel;
  }

  return "Abrir archivo daily";
}

function renderSeedPanel(seed, label, editable) {
  return `
    <div class="home-run-panel">
      <label class="seed-field">
        <span>${label}</span>
        <input
          data-seed-input="true"
          type="text"
          value="${escapeAttribute(seed)}"
          spellcheck="false"
          autocomplete="off"
          aria-label="Seed de run"
          ${editable ? "" : "readonly"}
        />
      </label>
      <button
        class="action-button seed-random-button"
        data-menu-action="random-seed"
        type="button"
        title="Nueva seed"
        aria-label="Nueva seed"
        ${editable ? "" : "disabled"}
      >
        ${icon("shuffle")}
        <span>Nueva seed</span>
      </button>
    </div>
  `;
}

function renderInfinitePanel(seed, progress = null) {
  const summary = getInfiniteSummary(progress);
  const bestRun = summary.bestRun;
  const lastRun = summary.lastRun;
  const bestCards = bestRun ? bestRun.cards : 0;
  const bestStars = bestRun ? bestRun.stars : 0;
  const bestEfficiency = bestRun ? formatEfficiency(bestRun.averageEfficiency) : "--";
  const bestStreak = bestRun ? bestRun.bestPerfectStreak : 0;
  const lastRunLabel = lastRun ? `${lastRun.cards}/${lastRun.stars}` : "--";

  return `
    <div class="infinite-overview">
      <div class="infinite-seed-card">
        <span class="infinite-seed-card__mark">${icon("shuffle")}</span>
        <label class="infinite-seed-card__field">
          <span>Seed</span>
          <input
            data-seed-input="true"
            type="text"
            value="${escapeAttribute(seed)}"
            spellcheck="false"
            autocomplete="off"
            aria-label="Seed de run"
          />
        </label>
        <button
          class="infinite-seed-button"
          data-menu-action="random-seed"
          type="button"
          title="Nueva seed"
          aria-label="Nueva seed"
        >
          ${icon("shuffle")}
          <span>Nueva</span>
        </button>
      </div>

      <section class="infinite-score-card" aria-label="Mejor marca infinita">
        <span class="infinite-score-card__icon">${icon("infinite")}</span>
        <div class="infinite-score-card__metrics">
          <span>
            <strong>${bestCards}</strong>
            <small>Cartas</small>
          </span>
          <span>
            <strong>${bestStars}</strong>
            <small>Estrellas</small>
          </span>
        </div>
        <div class="infinite-score-card__badges">
          <span>${bestEfficiency}</span>
          <span>Racha ${bestStreak}</span>
        </div>
      </section>

      <div class="infinite-stat-strip" aria-label="Ranking local infinito">
        <article class="infinite-stat-tile">
          <span>${icon("flag")}</span>
          <strong>${summary.runsCompleted}</strong>
          <small>Runs</small>
        </article>
        <article class="infinite-stat-tile">
          <span>${icon("trophy")}</span>
          <strong>${summary.totalCards}/${summary.totalStars}</strong>
          <small>Total</small>
        </article>
        <article class="infinite-stat-tile">
          <span>${icon("finish")}</span>
          <strong>${lastRunLabel}</strong>
          <small>Ultima</small>
        </article>
      </div>
    </div>
  `;
}

function renderTimeAttackPanel(seed, options = {}) {
  const selectedDuration = getTimeAttackDuration(options?.durationSeconds);

  return `
    ${renderSeedPanel(seed, "Seed de run", true)}
    <div class="mode-options" aria-label="Duracion de contra reloj">
      ${TIME_ATTACK_DURATIONS.map((duration) => `
        <button
          class="option-chip ${duration.seconds === selectedDuration.seconds ? "option-chip--active" : ""}"
          data-menu-action="select-time-attack-duration"
          data-duration="${duration.seconds}"
          type="button"
          aria-label="Contra reloj ${duration.label}"
        >
          ${icon("clock")}
          <span>${duration.shortLabel}</span>
        </button>
      `).join("")}
    </div>
  `;
}

function renderDailyPreviewPanel(options = {}, progress = null) {
  const normalizedOptions = normalizeDailyOptions(options);
  const selectedDaily = getDailyChallenge(normalizedOptions.dailyId);
  const selectedWeekly = getWeeklyChallenge(normalizedOptions.weeklyId);
  const challengeType = normalizedOptions.challengeType;
  const selectedChallenge = challengeType === WEEKLY_CHALLENGE_TYPE
    ? selectedWeekly
    : selectedDaily;
  const selectedResult = challengeType === WEEKLY_CHALLENGE_TYPE
    ? getWeeklyChallengeResult(progress, selectedWeekly.id)
    : getDailyChallengeResult(progress, selectedDaily.id);
  const streakStats = getDailyStreakStats(progress);
  const completedDaily = getDailyCompletedCount(progress);
  const dailyStars = getDailyTotalStars(progress);
  const completedWeekly = getWeeklyCompletedCount(progress);
  const weeklyStars = getWeeklyTotalStars(progress);

  return `
    <div class="challenge-summary challenge-summary--daily">
      <span>${challengeType === WEEKLY_CHALLENGE_TYPE ? "Weekly elegido" : "Daily elegido"}</span>
      <strong>${selectedChallenge.title}</strong>
      <small>${formatChallengeSummaryMeta(selectedChallenge, selectedResult, challengeType)}</small>
    </div>
    <div class="daily-preview-stats" aria-label="Resumen daily">
      <span>
        <strong>${dailyStars}</strong>
        <small>${completedDaily} dias</small>
      </span>
      <span>
        <strong>${streakStats.current}</strong>
        <small>Racha actual</small>
      </span>
      <span>
        <strong>${weeklyStars}</strong>
        <small>${completedWeekly} weekly</small>
      </span>
    </div>
  `;
}

function renderDailyPanel(options = {}, progress = null) {
  const normalizedOptions = normalizeDailyOptions(options);
  const suggestedDaily = getNextDailyChallengeToPlay(progress);
  const suggestedWeekly = getNextWeeklyChallengeToPlay(progress);
  const selectedDaily = getDailyChallenge(normalizedOptions.dailyId ?? suggestedDaily.id);
  const selectedWeekly = getWeeklyChallenge(normalizedOptions.weeklyId ?? suggestedWeekly?.id);
  const challengeType = normalizedOptions.challengeType;
  const selectedChallenge = challengeType === WEEKLY_CHALLENGE_TYPE
    ? selectedWeekly
    : selectedDaily;
  const selectedResult = challengeType === WEEKLY_CHALLENGE_TYPE
    ? getWeeklyChallengeResult(progress, selectedWeekly.id)
    : getDailyChallengeResult(progress, selectedDaily.id);
  const dailyMonth = normalizedOptions.dailyMonth ?? getDailyMonthKey(selectedDaily.id);
  const months = getDailyMonths();
  const selectedMonth = months.find((month) => month.id === dailyMonth) ?? months.at(-1);
  const selectedMonthIndex = months.findIndex((month) => month.id === selectedMonth.id);
  const monthChallenges = getDailyChallengesForMonth(selectedMonth.id);
  const streakStats = getDailyStreakStats(progress);

  return `
    ${renderChallengeTypeSwitch(challengeType, selectedDaily, selectedWeekly)}
    <div class="challenge-summary challenge-summary--daily">
      <span>${challengeType === WEEKLY_CHALLENGE_TYPE ? "Weekly Challenge" : "Archivo Daily"}</span>
      <strong>${selectedChallenge.title}</strong>
      <small>${formatChallengeSummaryMeta(selectedChallenge, selectedResult, challengeType)}</small>
    </div>
    ${renderChallengeSuggestion(challengeType, selectedDaily, selectedWeekly, suggestedDaily, suggestedWeekly, progress)}
    <div class="daily-calendar-header">
      <button
        class="daily-month-button"
        data-menu-action="daily-prev-month"
        type="button"
        aria-label="Mes anterior"
        ${selectedMonthIndex <= 0 ? "disabled" : ""}
      >
        &lt;
      </button>
      <strong>${selectedMonth.label}</strong>
      <button
        class="daily-month-button"
        data-menu-action="daily-next-month"
        type="button"
        aria-label="Mes siguiente"
        ${selectedMonthIndex >= months.length - 1 ? "disabled" : ""}
      >
        &gt;
      </button>
    </div>
    <div class="mode-options mode-options--days" aria-label="Dailies de ${selectedMonth.label}">
      ${monthChallenges.map((challenge) =>
        renderDailyDayButton(challenge, selectedDaily, suggestedDaily, progress)
      ).join("")}
    </div>
    ${renderDailyRecords(progress, selectedDaily, streakStats)}
    ${renderWeeklyPanel(progress, selectedWeekly, suggestedWeekly)}
  `;
}

function renderDailyScreen(root, options = {}) {
  const modeOptions = options.modeOptions ?? {};
  const progress = options.progress ?? null;
  const normalizedOptions = normalizeDailyOptions(modeOptions[MODE_IDS.DAILY] ?? {});
  const selectedDaily = getDailyChallenge(normalizedOptions.dailyId);
  const selectedWeekly = getWeeklyChallenge(normalizedOptions.weeklyId);
  const challengeType = normalizedOptions.challengeType;
  const selectedChallenge = challengeType === WEEKLY_CHALLENGE_TYPE
    ? selectedWeekly
    : selectedDaily;
  const selectedResult = challengeType === WEEKLY_CHALLENGE_TYPE
    ? getWeeklyChallengeResult(progress, selectedWeekly.id)
    : getDailyChallengeResult(progress, selectedDaily.id);
  const streakStats = getDailyStreakStats(progress);
  const playLabel = challengeType === WEEKLY_CHALLENGE_TYPE ? "Jugar weekly" : "Jugar daily";
  const audioSettings = options.audioSettings ?? {};

  root.innerHTML = `
    <main class="app-shell home-shell daily-shell">
      <header class="home-top daily-top">
        <div class="brand-lockup">
          <span class="brand-mark">3x3</span>
          <h1>Chess Chess</h1>
        </div>
        <div class="top-actions">
          <button
            class="mode-nav-button"
            data-menu-action="close-daily"
            type="button"
            title="Modos"
            aria-label="Volver a modos"
          >
            ${icon("map")}
            <span>Modos</span>
          </button>
          ${renderAudioControl(audioSettings)}
        </div>
      </header>

      <section class="daily-view" aria-label="Archivo Daily">
        <header class="daily-hero">
          <span>Archivo Daily</span>
          <strong>Daily</strong>
          <p>Elegí el desafio del dia, conserva la racha y completa weekly challenges sin saturar el menu principal.</p>
        </header>

        <section class="daily-status" aria-label="Estado daily">
          <span>
            <strong>${getDailyCompletedCount(progress)}</strong>
            <small>Dias completos</small>
          </span>
          <span>
            <strong>${getDailyTotalStars(progress)}</strong>
            <small>Estrellas daily</small>
          </span>
          <span>
            <strong>${streakStats.current}</strong>
            <small>Racha actual</small>
          </span>
          <span>
            <strong>${getWeeklyCompletedCount(progress)}</strong>
            <small>Weeklies</small>
          </span>
        </section>

        <section class="daily-archive-panel" aria-label="Calendario y weekly challenge">
          ${renderDailyPanel(normalizedOptions, progress)}
        </section>

        <section class="daily-command-panel" aria-label="Acciones daily">
          <div class="daily-selected-challenge">
            <span>Desafio elegido</span>
            <strong>${selectedChallenge.title}</strong>
            <small>${formatChallengeSummaryMeta(selectedChallenge, selectedResult, challengeType)}</small>
          </div>
          <button class="home-play-button daily-play-button" data-menu-action="start-mode" type="button">
            ${icon("play")}
            <span>${playLabel}</span>
          </button>
          ${options.hasActiveRun ? renderResumeRun(options.activeRun) : ""}
        </section>
      </section>
    </main>
  `;
}

function renderChallengeTypeSwitch(challengeType, selectedDaily, selectedWeekly) {
  return `
    <div class="challenge-switch" aria-label="Tipo de desafio">
      <button
        class="challenge-switch__button ${challengeType === DAILY_CHALLENGE_TYPE ? "challenge-switch__button--active" : ""}"
        data-menu-action="select-daily"
        data-daily-id="${selectedDaily.id}"
        type="button"
      >
        ${icon("calendar")}
        <span>Daily</span>
      </button>
      <button
        class="challenge-switch__button ${challengeType === WEEKLY_CHALLENGE_TYPE ? "challenge-switch__button--active" : ""}"
        data-menu-action="select-weekly"
        data-weekly-id="${selectedWeekly.id}"
        type="button"
      >
        ${icon("trophy")}
        <span>Weekly</span>
      </button>
    </div>
  `;
}

function renderChallengeSuggestion(
  challengeType,
  selectedDaily,
  selectedWeekly,
  suggestedDaily,
  suggestedWeekly,
  progress
) {
  if (challengeType === WEEKLY_CHALLENGE_TYPE) {
    const suggestedResult = getWeeklyChallengeResult(progress, suggestedWeekly.id);
    const showSuggestion = selectedWeekly.id !== suggestedWeekly.id || suggestedResult;

    return showSuggestion ? `
      <button
        class="daily-next-button"
        data-menu-action="select-weekly"
        data-weekly-id="${suggestedWeekly.id}"
        type="button"
      >
        ${icon("trophy")}
        <span>${suggestedResult ? "Weekly actual completo" : `Siguiente weekly: ${suggestedWeekly.title}`}</span>
      </button>
    ` : "";
  }

  const suggestedResult = getDailyChallengeResult(progress, suggestedDaily.id);
  const showSuggestion = selectedDaily.id !== suggestedDaily.id || suggestedResult;

  return showSuggestion ? `
    <button
      class="daily-next-button"
      data-menu-action="select-daily"
      data-daily-id="${suggestedDaily.id}"
      type="button"
    >
      ${icon("calendar")}
      <span>${suggestedResult ? "Daily actual completo" : `Siguiente pendiente: ${suggestedDaily.title}`}</span>
    </button>
  ` : "";
}

function renderDailyDayButton(challenge, selectedChallenge, suggestedChallenge, progress) {
  const result = getDailyChallengeResult(progress, challenge.id);
  const available = isDailyChallengeAvailable(challenge.id);
  const isSelected = available && challenge.id === selectedChallenge.id;
  const isSuggested = available && challenge.id === suggestedChallenge.id && !result;
  const stars = result?.stars ?? 0;
  const statusLabel = !available
    ? "bloqueado"
    : result
      ? `${stars} estrellas, ${result.moves} movs`
      : "pendiente";

  return `
    <button
      class="option-chip option-chip--day ${isSelected ? "option-chip--active" : ""} ${result ? "option-chip--completed" : ""} ${isSuggested ? "option-chip--suggested" : ""} ${available ? "" : "option-chip--locked"}"
      ${available ? 'data-menu-action="select-daily"' : ""}
      data-daily-id="${challenge.id}"
      type="button"
      aria-label="${challenge.title}, ${statusLabel}"
      ${available ? "" : "disabled"}
    >
      <span class="daily-day-number">${challenge.day}</span>
      <span class="daily-day-stars" aria-hidden="true">${result ? renderDailyStars(stars) : available ? "" : icon("lock")}</span>
    </button>
  `;
}

function renderDailyRecords(progress, selectedDaily, streakStats) {
  const selectedResult = getDailyChallengeResult(progress, selectedDaily.id);
  const completedCount = getDailyCompletedCount(progress);
  const totalStars = getDailyTotalStars(progress);
  const completedToday = streakStats.completedToday ? "Hoy completo" : "Hoy pendiente";

  return `
    <div class="daily-records daily-records--expanded" aria-label="Ranking local daily">
      <article class="daily-record-card">
        <strong>Tu mejor</strong>
        <small>${selectedResult ? formatDailyRecord(selectedResult) : "Sin completar"}</small>
      </article>
      <article class="daily-record-card">
        <strong>Ranking local</strong>
        <small>${totalStars} estrellas | ${completedCount} dias</small>
      </article>
      <article class="daily-record-card daily-record-card--streak">
        ${renderStreakFlame(streakStats.current)}
        <strong>Racha actual</strong>
        <small>${streakStats.current} dias | ${completedToday}</small>
      </article>
      <article class="daily-record-card">
        <strong>Mejor racha</strong>
        <small>${streakStats.best} dias seguidos</small>
      </article>
    </div>
  `;
}

function renderWeeklyPanel(progress, selectedWeekly, suggestedWeekly) {
  const selectedResult = getWeeklyChallengeResult(progress, selectedWeekly.id);
  const completedCount = getWeeklyCompletedCount(progress);
  const totalStars = getWeeklyTotalStars(progress);

  return `
    <section class="weekly-panel" aria-label="Weekly challenge">
      <div class="weekly-panel__header">
        <span>Weekly Challenge</span>
        <strong>${selectedWeekly.title}</strong>
        <small>${selectedWeekly.rangeLabel}${selectedResult ? ` | ${formatWeeklyResult(selectedResult)}` : " | Pendiente"}</small>
      </div>
      <div class="weekly-list" aria-label="Semanas del archivo">
        ${WEEKLY_CHALLENGES.map((challenge) =>
          renderWeeklyButton(challenge, selectedWeekly, suggestedWeekly, progress)
        ).join("")}
      </div>
      <div class="daily-records daily-records--weekly" aria-label="Ranking local weekly">
        <article class="daily-record-card">
          <strong>Ranking weekly</strong>
          <small>${totalStars} estrellas | ${completedCount} semanas</small>
        </article>
        <article class="daily-record-card">
          <strong>Semana elegida</strong>
          <small>${selectedResult ? formatWeeklyRecord(selectedResult) : "Sin completar"}</small>
        </article>
        <article class="daily-record-card">
          <strong>Records mundo</strong>
          <small>Proximamente</small>
        </article>
      </div>
    </section>
  `;
}

function renderWeeklyButton(challenge, selectedWeekly, suggestedWeekly, progress) {
  const result = getWeeklyChallengeResult(progress, challenge.id);
  const available = isWeeklyChallengeAvailable(challenge.id);
  const isSelected = available && challenge.id === selectedWeekly.id;
  const isSuggested = available && challenge.id === suggestedWeekly.id && !result;
  const statusLabel = !available
    ? "bloqueado"
    : result
      ? `${result.stars} estrellas, ${result.cards} cartas`
      : "pendiente";

  return `
    <button
      class="weekly-chip ${isSelected ? "weekly-chip--active" : ""} ${result ? "weekly-chip--completed" : ""} ${isSuggested ? "weekly-chip--suggested" : ""} ${available ? "" : "weekly-chip--locked"}"
      ${available ? 'data-menu-action="select-weekly"' : ""}
      data-weekly-id="${challenge.id}"
      type="button"
      aria-label="${challenge.title}, ${statusLabel}"
      ${available ? "" : "disabled"}
    >
      <span class="weekly-chip__number">${challenge.week}</span>
      <span class="weekly-chip__body">
        <strong>${challenge.label}</strong>
        <small>${available ? (result ? renderDailyStars(Math.min(3, result.stars)) : challenge.rangeLabel) : icon("lock")}</small>
      </span>
    </button>
  `;
}

function renderRecordsScreen(root, options = {}) {
  const progress = options.progress ?? null;
  const infiniteSummary = getInfiniteSummary(progress);
  const timeAttackRecords = getTimeAttackRecords(progress);
  const dailyRecords = getRankedDailyRecords(progress);
  const weeklyRecords = getRankedWeeklyRecords(progress);
  const towerRecords = getRankedTowerRecords(progress);
  const audioSettings = options.audioSettings ?? {};
  const recordCards = [
    renderInfiniteRecordsCard(infiniteSummary),
    renderTimeAttackRecordsCard(timeAttackRecords),
    renderDailyRecordsCard(dailyRecords, progress),
    renderWeeklyRecordsCard(weeklyRecords, progress),
    renderTowerRecordsCard(towerRecords, progress)
  ].join("");

  root.innerHTML = `
    <main class="app-shell home-shell records-shell">
      <header class="home-top records-top">
        <div class="brand-lockup">
          <span class="brand-mark">3x3</span>
          <h1>Chess Chess</h1>
        </div>
        <div class="top-actions">
          <button
            class="mode-nav-button"
            data-menu-action="close-records"
            type="button"
            title="Modos"
            aria-label="Volver a modos"
          >
            ${icon("map")}
            <span>Modos</span>
          </button>
          ${renderAudioControl(audioSettings)}
        </div>
      </header>

      <section class="records-view" aria-label="Rankings locales">
        <header class="records-hero">
          <span>Ranking local</span>
          <strong>Records</strong>
          <p>Marcas guardadas por modo desde este dispositivo.</p>
        </header>

        <section class="records-status" aria-label="Resumen de records">
          <span>
            <strong>${infiniteSummary.runsCompleted}</strong>
            <small>Runs infinitas</small>
          </span>
          <span>
            <strong>${timeAttackRecords.runsCompleted}</strong>
            <small>Contra reloj</small>
          </span>
          <span>
            <strong>${getDailyCompletedCount(progress)}</strong>
            <small>Dailies</small>
          </span>
          <span>
            <strong>${getTowerTotalStars(progress)}/${getTowerMaxStars()}</strong>
            <small>Torre</small>
          </span>
        </section>

        <section class="records-board" aria-label="Records por modo">
          ${recordCards}
        </section>

        ${options.hasActiveRun ? renderResumeRun(options.activeRun) : ""}
      </section>
    </main>
  `;
}

function renderCollectionScreen(root, options = {}) {
  const progress = options.progress ?? null;
  const audioSettings = options.audioSettings ?? {};
  const achievementStats = getAchievementStats(progress);
  const collectionStats = getCollectionStats(progress);
  const achievements = getAchievementStates(progress);
  const collectionItems = getCollectionStates(progress);

  root.innerHTML = `
    <main class="app-shell home-shell collection-shell">
      <header class="home-top collection-top">
        <div class="brand-lockup">
          <span class="brand-mark">3x3</span>
          <h1>Chess Chess</h1>
        </div>
        <div class="top-actions">
          <button
            class="mode-nav-button"
            data-menu-action="close-collection"
            type="button"
            title="Modos"
            aria-label="Volver a modos"
          >
            ${icon("map")}
            <span>Modos</span>
          </button>
          ${renderAudioControl(audioSettings)}
        </div>
      </header>

      <section class="collection-view" aria-label="Logros y colecciones">
        <header class="collection-hero">
          <span>Progreso permanente</span>
          <strong>Logros y coleccion</strong>
          <p>Desbloqueos locales por jugar Infinito, Daily, Contra reloj y Torre.</p>
        </header>

        <section class="collection-status" aria-label="Resumen de coleccion">
          <span>
            <strong>${achievementStats.unlocked}/${achievementStats.total}</strong>
            <small>Logros</small>
          </span>
          <span>
            <strong>${collectionStats.unlocked}/${collectionStats.total}</strong>
            <small>Coleccion</small>
          </span>
          <span>
            <strong>${achievementStats.percent}%</strong>
            <small>Progreso</small>
          </span>
        </section>

        <section class="achievement-section" aria-label="Logros">
          <div class="collection-section-heading">
            ${icon("badge")}
            <span>
              <strong>Logros</strong>
              <small>${achievementStats.locked} pendientes</small>
            </span>
          </div>
          <div class="achievement-grid">
            ${achievements.map(renderAchievementCard).join("")}
          </div>
        </section>

        <section class="collection-section" aria-label="Colecciones">
          <div class="collection-section-heading">
            ${icon("collection")}
            <span>
              <strong>Colecciones</strong>
              <small>Insignias, tableros y piezas</small>
            </span>
          </div>
          ${COLLECTION_CATEGORIES.map((category) =>
            renderCollectionCategory(category, collectionItems.filter((item) => item.category === category.id))
          ).join("")}
        </section>

        ${options.hasActiveRun ? renderResumeRun(options.activeRun) : ""}
      </section>
    </main>
  `;
}

function renderAchievementCard(achievement) {
  return `
    <article class="achievement-card ${achievement.unlocked ? "achievement-card--unlocked" : ""}">
      <span class="achievement-card__icon">${icon(achievement.icon)}</span>
      <span class="achievement-card__body">
        <small>${achievement.category}</small>
        <strong>${achievement.title}</strong>
        <span>${achievement.description}</span>
      </span>
      <span class="achievement-card__status">
        <strong>${achievement.unlocked ? "Listo" : `${achievement.value}/${achievement.goal}`}</strong>
        <span class="achievement-progress" aria-hidden="true">
          <span style="width: ${achievement.percent}%"></span>
        </span>
      </span>
    </article>
  `;
}

function renderCollectionCategory(category, items) {
  return `
    <article class="collection-category">
      <header class="collection-category__header">
        <span>${icon(category.icon)}</span>
        <strong>${category.title}</strong>
      </header>
      <div class="collection-grid">
        ${items.map(renderCollectionItem).join("")}
      </div>
    </article>
  `;
}

function renderCollectionItem(item) {
  return `
    <article class="collection-item ${item.unlocked ? "collection-item--unlocked" : "collection-item--locked"}">
      <span class="collection-item__preview">
        ${renderCollectionPreview(item)}
      </span>
      <span class="collection-item__body">
        <small>${item.rarity}</small>
        <strong>${item.title}</strong>
        <span>${item.description}</span>
      </span>
      <span class="collection-item__state">
        ${item.unlocked ? "Desbloqueado" : `${icon("lock")} Bloqueado`}
      </span>
    </article>
  `;
}

function renderCollectionPreview(item) {
  if (item.swatch) {
    return `<span class="collection-swatch collection-swatch--${item.swatch}"></span>`;
  }

  if (item.pieceId) {
    return renderPieceSprite(item.pieceId, { compact: true });
  }

  return icon(item.icon ?? "badge");
}

function renderInfiniteRecordsCard(summary) {
  const bestRun = summary.bestRun;
  const rows = bestRun
    ? [
        {
          label: "Mejor run",
          value: `${formatCards(bestRun.cards)} | ${bestRun.stars} estrellas`,
          meta: `${formatMoves(bestRun.moves)} | ${formatEfficiency(bestRun.averageEfficiency)} | racha ${bestRun.bestPerfectStreak}`
        },
        {
          label: "Acumulado",
          value: `${formatCards(summary.totalCards)} | ${summary.totalStars} estrellas`,
          meta: `${summary.runsCompleted} runs cerradas`
        }
      ]
    : [];

  return renderRecordsCard({
    iconName: "infinite",
    title: "Infinito",
    subtitle: bestRun ? "Mejor carrera libre" : "Sin records",
    rows,
    empty: "Finaliza una run infinita para crear tu primer record."
  });
}

function renderTimeAttackRecordsCard(records) {
  const rows = TIME_ATTACK_DURATIONS.map((duration) => {
    const record = records.durations[String(duration.seconds)]?.bestRun ?? null;

    return record
      ? {
          label: duration.label,
          value: `${formatCards(record.cards)} | ${record.stars} estrellas`,
          meta: `${formatMoves(record.moves)} | ${formatEfficiency(record.averageEfficiency)} | racha ${record.bestPerfectStreak}`
        }
      : {
          label: duration.label,
          value: "Sin marca",
          meta: "Pendiente"
        };
  });
  const hasRecord = rows.some((row) => row.value !== "Sin marca");

  return renderRecordsCard({
    iconName: "clock",
    title: "Contra reloj",
    subtitle: hasRecord ? `${records.runsCompleted} intentos cerrados` : "Sin records",
    rows,
    empty: "Juga contra reloj para guardar marcas por duracion."
  });
}

function renderDailyRecordsCard(records, progress) {
  return renderRecordsCard({
    iconName: "calendar",
    title: "Daily",
    subtitle: `${getDailyTotalStars(progress)} estrellas | ${getDailyCompletedCount(progress)} dias`,
    rows: records.slice(0, 5).map(({ challenge, result }) => ({
      label: challenge.title,
      value: `${result.stars} estrellas`,
      meta: `${formatMoves(result.moves)} | ${formatDuration(result.elapsedMs)}${result.secretPurple ? " | morada" : ""}`
    })),
    empty: "Completa un daily para aparecer aca."
  });
}

function renderWeeklyRecordsCard(records, progress) {
  return renderRecordsCard({
    iconName: "trophy",
    title: "Weekly",
    subtitle: `${getWeeklyTotalStars(progress)} estrellas | ${getWeeklyCompletedCount(progress)} semanas`,
    rows: records.slice(0, 5).map(({ challenge, result }) => ({
      label: challenge.title,
      value: `${result.stars} estrellas | ${formatCards(result.cards)}`,
      meta: `${formatMoves(result.moves)} | ${formatDuration(result.elapsedMs)} | racha ${result.bestPerfectStreak}`
    })),
    empty: "Completa un weekly para guardar tu primer ranking."
  });
}

function renderTowerRecordsCard(records, progress) {
  return renderRecordsCard({
    iconName: "map",
    title: "Torre",
    subtitle: `${getTowerTotalStars(progress)}/${getTowerMaxStars()} estrellas`,
    rows: records.slice(0, 5).map(({ level, result }) => ({
      label: `${level.label}: ${level.title}`,
      value: `${result.stars}/3 estrellas`,
      meta: `${formatMoves(result.moves)} | ${formatResets(result.resets)}${result.secretPurple ? " | morada" : ""}`
    })),
    empty: "Supera un piso de Torre para entrar al ranking."
  });
}

function renderRecordsCard({ iconName, title, subtitle, rows, empty }) {
  return `
    <article class="records-card">
      <header class="records-card__header">
        <span class="records-card__icon">${icon(iconName)}</span>
        <span class="records-card__title">
          <strong>${title}</strong>
          <small>${subtitle}</small>
        </span>
      </header>
      ${rows.length > 0 ? renderRecordRows(rows) : `<p class="records-empty">${empty}</p>`}
    </article>
  `;
}

function renderRecordRows(rows) {
  return `
    <ol class="records-list">
      ${rows.map((row, index) => `
        <li class="records-row">
          <span class="records-row__rank">${index + 1}</span>
          <span class="records-row__body">
            <strong>${row.label}</strong>
            <small>${row.meta}</small>
          </span>
          <span class="records-row__value">${row.value}</span>
        </li>
      `).join("")}
    </ol>
  `;
}

function getRankedDailyRecords(progress) {
  return DAILY_CHALLENGES
    .map((challenge) => ({
      challenge,
      result: getDailyChallengeResult(progress, challenge.id)
    }))
    .filter((entry) => entry.result)
    .sort((a, b) => compareSingleCardResults(a.result, b.result));
}

function getRankedWeeklyRecords(progress) {
  return WEEKLY_CHALLENGES
    .map((challenge) => ({
      challenge,
      result: getWeeklyChallengeResult(progress, challenge.id)
    }))
    .filter((entry) => entry.result)
    .sort((a, b) => compareWeeklyResults(a.result, b.result));
}

function getRankedTowerRecords(progress) {
  return TOWER_LEVELS
    .map((level) => ({
      level,
      result: getTowerLevelResult(progress, level.id)
    }))
    .filter((entry) => entry.result)
    .sort((a, b) => compareSingleCardResults(a.result, b.result));
}

function compareSingleCardResults(a, b) {
  if (a.stars !== b.stars) {
    return b.stars - a.stars;
  }

  if (a.secretPurple !== b.secretPurple) {
    return a.secretPurple ? -1 : 1;
  }

  if (a.moves !== b.moves) {
    return a.moves - b.moves;
  }

  if (a.resets !== b.resets) {
    return a.resets - b.resets;
  }

  return (a.elapsedMs ?? 0) - (b.elapsedMs ?? 0);
}

function compareWeeklyResults(a, b) {
  if (a.stars !== b.stars) {
    return b.stars - a.stars;
  }

  if (a.cards !== b.cards) {
    return b.cards - a.cards;
  }

  if (a.bestPerfectStreak !== b.bestPerfectStreak) {
    return b.bestPerfectStreak - a.bestPerfectStreak;
  }

  if (a.moves !== b.moves) {
    return a.moves - b.moves;
  }

  if (a.resets !== b.resets) {
    return a.resets - b.resets;
  }

  return (a.elapsedMs ?? 0) - (b.elapsedMs ?? 0);
}

function renderTowerPanel(options = {}, progress = null) {
  const selectedLevel = getTowerLevel(resolveTowerLevelId(progress, options?.levelId));
  const selectedResult = getTowerLevelResult(progress, selectedLevel.id);
  const completedLevels = getTowerCompletedCount(progress);
  const totalStars = getTowerTotalStars(progress);
  const towerMaxStars = getTowerMaxStars();
  const levelContext = selectedLevel.chapter
    ? `${selectedLevel.chapter} | ${selectedLevel.seed}`
    : selectedLevel.seed;

  return `
    <div class="challenge-summary challenge-summary--tower">
      <span>Camino de Torre</span>
      <strong>${selectedLevel.label}: ${selectedLevel.title}</strong>
      <small>${levelContext}${selectedResult ? ` | Mejor: ${formatTowerResult(selectedResult)}` : " | Sin completar"}</small>
    </div>
    <div class="tower-preview-stats" aria-label="Progreso de torre">
      <span>
        <strong>${completedLevels}/${TOWER_LEVELS.length}</strong>
        <small>Pisos</small>
      </span>
      <span>
        <strong>${totalStars}/${towerMaxStars}</strong>
        <small>Estrellas</small>
      </span>
      <span>
        <strong>${selectedResult ? `${selectedResult.stars}/3` : "0/3"}</strong>
        <small>Piso actual</small>
      </span>
    </div>
  `;
}

function renderTowerScreen(root, options = {}) {
  const modeOptions = options.modeOptions ?? {};
  const progress = options.progress ?? null;
  const selectedLevel = getTowerLevel(resolveTowerLevelId(progress, modeOptions[MODE_IDS.TOWER]?.levelId));
  const selectedResult = getTowerLevelResult(progress, selectedLevel.id);
  const completedLevels = getTowerCompletedCount(progress);
  const totalStars = getTowerTotalStars(progress);
  const towerMaxStars = getTowerMaxStars();
  const audioSettings = options.audioSettings ?? {};

  root.innerHTML = `
    <main class="app-shell home-shell tower-shell">
      <header class="home-top tower-top">
        <div class="brand-lockup">
          <span class="brand-mark">3x3</span>
          <h1>Chess Chess</h1>
        </div>
        <div class="top-actions">
          <button
            class="mode-nav-button"
            data-menu-action="close-tower"
            type="button"
            title="Modos"
            aria-label="Volver a modos"
          >
            ${icon("map")}
            <span>Modos</span>
          </button>
          ${renderAudioControl(audioSettings)}
        </div>
      </header>

      <section class="tower-view" aria-label="Torre de niveles">
        <header class="tower-hero">
          <span>Modo Torre</span>
          <strong>Torre</strong>
          <p>Subi desde la tierra hasta la cumbre, junta estrellas y desbloquea cada piso.</p>
        </header>

        <section class="tower-status" aria-label="Estado de torre">
          <span>
            <strong>${selectedLevel.label}</strong>
            <small>${selectedLevel.title}</small>
          </span>
          <span>
            <strong>${completedLevels}/${TOWER_LEVELS.length}</strong>
            <small>Pisos</small>
          </span>
          <span>
            <strong>${totalStars}/${towerMaxStars}</strong>
            <small>Estrellas</small>
          </span>
        </section>

        <section class="tower-map-shell">
          <div class="tower-map" aria-label="Recorrido de torre">
            ${[...TOWER_LEVELS].reverse().map((level) =>
              renderTowerFloor(level, TOWER_LEVELS.indexOf(level), selectedLevel, progress)
            ).join("")}
          </div>
        </section>

        <section class="tower-command-panel" aria-label="Acciones de torre">
          <div class="tower-selected-level">
            <span>Piso elegido</span>
            <strong>${selectedLevel.label}: ${selectedLevel.title}</strong>
            <small>${selectedLevel.chapter ? `${selectedLevel.chapter} | ` : ""}${selectedLevel.seed}${selectedResult ? ` | Mejor: ${formatTowerResult(selectedResult)}` : " | Sin completar"}</small>
          </div>
          <button class="home-play-button tower-play-button" data-menu-action="start-tower" type="button">
            ${icon("play")}
            <span>Jugar ${selectedLevel.label}</span>
          </button>
          ${options.hasActiveRun ? renderResumeRun(options.activeRun) : ""}
        </section>
      </section>
    </main>
  `;
}

function renderTowerFloor(level, index, selectedLevel, progress) {
  const result = getTowerLevelResult(progress, level.id);
  const stars = result?.stars ?? 0;
  const unlocked = isTowerLevelUnlocked(progress, level.id);
  const side = index % 2 === 0 ? "left" : "right";
  const stateLabel = unlocked
    ? result
      ? `Mejor: ${formatTowerResult(result)}`
      : "Disponible"
    : "Bloqueado";

  return `
    <button
      class="tower-floor tower-floor--${side} ${level.id === selectedLevel.id ? "tower-floor--active" : ""} ${stars > 0 ? "tower-floor--completed" : ""} ${unlocked ? "" : "tower-floor--locked"}"
      ${unlocked ? 'data-menu-action="select-tower-level"' : ""}
      data-level-id="${level.id}"
      type="button"
      aria-label="${level.label} ${level.title}, ${unlocked ? `${stars} de 3 estrellas` : "bloqueado"}"
      ${unlocked ? "" : "disabled"}
    >
      <span class="tower-floor__card">
        <span class="tower-floor__label">${level.label}</span>
        <strong>${level.title}</strong>
        <small>${level.chapter ? `${level.chapter} | ` : ""}${stateLabel}</small>
      </span>
      <span class="tower-floor__marker" aria-hidden="true">
        ${unlocked ? `<span>${index + 1}</span>` : icon("lock")}
      </span>
      <span class="tower-floor__stars" aria-hidden="true">
        ${unlocked ? renderTowerStars(stars) : ""}
      </span>
    </button>
  `;
}

function renderExplorationScreen(root, options = {}) {
  const state = options.explorationState;
  const audioSettings = options.audioSettings ?? {};
  const stats = getExplorationStats(state);
  const currentChest = state ? getChestAt(state, state.player) : null;
  const canOpenChest = Boolean(currentChest && !currentChest.opened && !state.gameOver);

  root.innerHTML = `
    <main class="app-shell home-shell exploration-shell">
      <header class="home-top exploration-top">
        <div class="brand-lockup">
          <span class="brand-mark">3x3</span>
          <h1>Chess Chess</h1>
        </div>
        <div class="top-actions">
          <button
            class="mode-nav-button"
            data-menu-action="close-exploration"
            type="button"
            title="Modos"
            aria-label="Volver a modos"
          >
            ${icon("map")}
            <span>Modos</span>
          </button>
          ${renderAudioControl(audioSettings)}
        </div>
      </header>

      <section class="exploration-view" aria-label="Modo exploracion procedural">
        <header class="exploration-hero">
          <span>Modo Exploracion</span>
          <strong>Exploracion</strong>
          <p>Camina por un mapa procedural, revela zonas ocultas y abre cofres resolviendo puzzles de una carta.</p>
        </header>

        <section class="exploration-status" aria-label="Estado de exploracion">
          <span>
            ${icon("heart")}
            <strong>${renderExplorationLives(stats.lives)}</strong>
            <small>Vidas</small>
          </span>
          <span>
            ${icon("chest")}
            <strong>${stats.openedChests}/${stats.totalChests}</strong>
            <small>Cofres</small>
          </span>
          <span>
            ${icon("collection")}
            <strong>${stats.lootCount}</strong>
            <small>Loot</small>
          </span>
          <span>
            ${icon("compass")}
            <strong>${state?.seed ?? "--"}</strong>
            <small>Seed</small>
          </span>
        </section>

        <section class="exploration-layout">
          <section class="exploration-map-card" aria-label="Mapa explorado">
            <div class="section-heading">
              <span>Mapa</span>
              <strong>${state?.status ?? "Listo"}</strong>
            </div>
            ${state ? renderExplorationMap(state) : '<p class="empty-state">Inicia una expedicion para crear el mapa.</p>'}
            ${renderExplorationControls(state)}
          </section>

          <aside class="exploration-command-panel" aria-label="Acciones de exploracion">
            <div class="exploration-current-card">
              <span>${currentChest ? "Casilla actual" : "Objetivo"}</span>
              <strong>${currentChest ? (currentChest.opened ? "Cofre abierto" : "Cofre encontrado") : state?.gameOver ? "Expedicion perdida" : "Busca un cofre"}</strong>
              <small>${formatExplorationCurrentMeta(state, currentChest)}</small>
            </div>

            ${state?.gameOver ? `
              <button class="home-play-button exploration-primary-action" data-menu-action="new-exploration" type="button">
                ${icon("compass")}
                <span>Nueva expedicion</span>
              </button>
            ` : `
              <button
                class="home-play-button exploration-primary-action ${canOpenChest ? "" : "home-play-button--secondary"}"
                data-menu-action="open-exploration-chest"
                type="button"
                ${canOpenChest ? "" : "disabled"}
              >
                ${icon("chest")}
                <span>${canOpenChest ? "Abrir cofre" : "Explora hasta un cofre"}</span>
              </button>
            `}

            <button class="exploration-secondary-action" data-menu-action="new-exploration" type="button">
              ${icon("shuffle")}
              <span>Nueva seed de mapa</span>
            </button>

            ${renderExplorationLastResult(state)}
            ${renderExplorationLoot(state)}
            ${options.hasActiveRun ? renderResumeRun(options.activeRun) : ""}
          </aside>
        </section>
      </section>
    </main>
  `;
}

function renderExplorationMap(state) {
  const tiles = getExplorationViewport(state);

  return `
    <div class="exploration-map" aria-label="Vista cercana del mapa">
      ${tiles.map((tile) => renderExplorationTile(tile)).join("")}
    </div>
  `;
}

function renderExplorationTile(tile) {
  const disabled = !tile.inside || !tile.discovered || !tile.isAdjacent;
  const classes = [
    "exploration-tile",
    `exploration-tile--${tile.inside ? tile.terrain : "void"}`,
    tile.discovered ? "exploration-tile--discovered" : "exploration-tile--fog",
    tile.isPlayer ? "exploration-tile--player" : "",
    tile.chest ? "exploration-tile--chest" : "",
    tile.chest?.opened ? "exploration-tile--opened" : "",
    tile.isAdjacent ? "exploration-tile--adjacent" : ""
  ].filter(Boolean).join(" ");
  const label = tile.isPlayer
    ? "Peon explorador"
    : tile.chest
      ? tile.chest.opened
        ? "Cofre abierto"
        : "Cofre cerrado"
      : tile.discovered
        ? "Casilla explorada"
        : "Niebla";

  return `
    <button
      class="${classes}"
      data-menu-action="move-explorer-to"
      data-x="${tile.x}"
      data-y="${tile.y}"
      type="button"
      aria-label="${label}"
      ${disabled ? "disabled" : ""}
    >
      <span class="exploration-tile__fog" aria-hidden="true"></span>
      ${tile.chest && tile.discovered ? `<span class="exploration-tile__chest">${icon("chest")}</span>` : ""}
      ${tile.isPlayer ? `<span class="exploration-tile__player">${icon("pawn")}</span>` : ""}
    </button>
  `;
}

function renderExplorationControls(state) {
  return `
    <div class="exploration-controls" aria-label="Mover explorador">
      ${renderExplorationDirectionButton("up", "arrowUp", "Arriba", state)}
      ${renderExplorationDirectionButton("left", "arrowLeft", "Izquierda", state)}
      ${renderExplorationDirectionButton("right", "arrowRight", "Derecha", state)}
      ${renderExplorationDirectionButton("down", "arrowDown", "Abajo", state)}
    </div>
  `;
}

function renderExplorationDirectionButton(direction, iconName, label, state) {
  return `
    <button
      class="exploration-dir exploration-dir--${direction}"
      data-menu-action="move-explorer"
      data-direction="${direction}"
      type="button"
      aria-label="${label}"
      ${state?.gameOver ? "disabled" : ""}
    >
      ${icon(iconName)}
    </button>
  `;
}

function renderExplorationLives(lives) {
  return Array.from({ length: 5 }, (_, index) =>
    `<i class="${index < lives ? "is-live" : ""}">${icon("heart")}</i>`
  ).join("");
}

function renderExplorationLastResult(state) {
  const result = state?.lastResult;

  if (!result) {
    return `
      <div class="exploration-result exploration-result--idle">
        <span>${icon("compass")}</span>
        <strong>Sin encuentros</strong>
        <small>El primer cofre va a mostrar su resultado aca.</small>
      </div>
    `;
  }

  if (result.type === "failed") {
    return `
      <div class="exploration-result exploration-result--failed">
        <span>${icon("heart")}</span>
        <strong>Sin estrellas</strong>
        <small>Perdiste una vida. El cofre sigue cerrado.</small>
      </div>
    `;
  }

  return `
    <div class="exploration-result exploration-result--loot">
      <span>${icon("chest")}</span>
      <strong>${result.loot.rarityLabel}: ${result.loot.title}</strong>
      <small>${result.stars} estrellas | ${result.moves} ${result.moves === 1 ? "mov" : "movs"}</small>
    </div>
  `;
}

function renderExplorationLoot(state) {
  const loot = state?.loot ?? [];

  return `
    <div class="exploration-loot" aria-label="Loot reciente">
      <div class="section-heading">
        <span>Loot</span>
        <strong>${loot.length}</strong>
      </div>
      ${
        loot.length === 0
          ? '<p class="empty-state">Los cofres abiertos van a aparecer aca.</p>'
          : loot.slice(0, 6).map((item) => `
            <span class="exploration-loot-item exploration-loot-item--${item.rarity}">
              ${icon("badge")}
              <strong>${item.title}</strong>
              <small>${item.rarityLabel}</small>
            </span>
          `).join("")
      }
    </div>
  `;
}

function formatExplorationCurrentMeta(state, chest) {
  if (!state) {
    return "Sin mapa activo";
  }

  if (state.gameOver) {
    return "Volves a empezar con una nueva seed";
  }

  if (!chest) {
    return "Las flechas del teclado tambien mueven al peon";
  }

  if (chest.opened) {
    return chest.loot ? `${chest.loot.rarityLabel}: ${chest.loot.title}` : "Ya reclamado";
  }

  return `${chest.id.toUpperCase()} | ${chest.attempts ?? 0} intentos`;
}

function renderTowerStars(stars) {
  return Array.from({ length: 3 }, (_, index) => {
    const filled = index < stars;
    return `<span class="tower-node__star ${filled ? "tower-node__star--filled" : ""}">&#9733;</span>`;
  }).join("");
}

function renderTutorialPanel() {
  return `
    <div class="challenge-summary challenge-summary--tutorial">
      <span>Guia inicial</span>
      <strong>${TUTORIAL_LESSONS.length} lecciones cortas</strong>
      <small>Movimiento, giro, espejos, combo y caballo</small>
    </div>
  `;
}

function renderExplorationPanel() {
  return `
    <div class="challenge-summary challenge-summary--exploration">
      <span>Expedicion procedural</span>
      <strong>Niebla, cofres y 5 vidas</strong>
      <small>Explora con flechas o mouse. Cada cofre abre un puzzle.</small>
    </div>
    <div class="exploration-preview-stats" aria-label="Reglas de exploracion">
      <span>
        ${icon("heart")}
        <strong>5</strong>
        <small>Vidas</small>
      </span>
      <span>
        ${icon("chest")}
        <strong>Loot</strong>
        <small>Por estrellas</small>
      </span>
      <span>
        ${icon("compass")}
        <strong>Fog</strong>
        <small>Mapa oculto</small>
      </span>
    </div>
  `;
}

function renderResumeRun(activeRun, prominent = false) {
  const completedCards = activeRun?.completedCards ?? 0;
  const modeLabel = getModeItem(activeRun?.modeId).title;

  return `
    <button
      class="resume-run-button ${prominent ? "resume-run-button--primary" : ""}"
      data-menu-action="resume-run"
      type="button"
      aria-label="Continuar run"
    >
      ${icon("play")}
      <span>Continuar</span>
      <strong>${modeLabel} | ${completedCards} ${completedCards === 1 ? "carta" : "cartas"}</strong>
    </button>
  `;
}

function renderModeButton(mode, selectedModeId, progress = null) {
  const isSelected = mode.id === selectedModeId;
  const status = getModeStatus(mode, progress);

  return `
    <button
      class="mode-button ${isSelected ? "mode-button--active" : ""} ${mode.enabled ? "" : "mode-button--locked"}"
      data-mode="${mode.id}"
      type="button"
      ${mode.enabled ? 'data-menu-action="select-mode"' : "disabled"}
      aria-label="${mode.enabled ? `Seleccionar ${mode.title}` : mode.title}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      <span class="mode-button__icon">${icon(mode.icon)}</span>
      <span class="mode-button__body">
        <strong>${mode.title}</strong>
        <span>${status}</span>
      </span>
      ${isSelected ? '<span class="mode-button__badge">Actual</span>' : ""}
    </button>
  `;
}

function getModeStatus(mode, progress = null) {
  if (mode.id === MODE_IDS.INFINITE) {
    const bestRun = getInfiniteSummary(progress).bestRun;

    if (bestRun) {
      return `${formatCards(bestRun.cards)} | ${bestRun.stars} estrellas`;
    }
  }

  if (mode.id === MODE_IDS.TOWER) {
    const totalStars = getTowerTotalStars(progress);
    return totalStars > 0
      ? `${totalStars}/${getTowerMaxStars()} estrellas`
      : `${TOWER_LEVELS.length} niveles`;
  }

  if (mode.id === MODE_IDS.DAILY && getDailyCompletedCount(progress) > 0) {
    const streakStats = getDailyStreakStats(progress);
    return `${getDailyCompletedCount(progress)} dias | ${getDailyTotalStars(progress)} estrellas | racha ${streakStats.current}`;
  }

  if (mode.id === EXPLORATION_MODE_ID) {
    return "Cofres, loot y niebla";
  }

  return mode.status;
}

function formatTowerResult(result) {
  return `${result.stars} estrellas, ${result.moves} ${result.moves === 1 ? "mov" : "movs"}`;
}

function formatDailyResult(result) {
  return `${result.stars} estrellas, ${result.moves} ${result.moves === 1 ? "mov" : "movs"}, ${formatDuration(result.elapsedMs)}`;
}

function formatDailyRecord(result) {
  return `${result.stars} estrellas | ${result.moves} ${result.moves === 1 ? "mov" : "movs"} | ${formatDuration(result.elapsedMs)}`;
}

function formatChallengeSummaryMeta(challenge, result, challengeType) {
  if (challengeType === WEEKLY_CHALLENGE_TYPE) {
    return `${challenge.seed}${result ? ` | ${formatWeeklyResult(result)}` : " | Pendiente"}`;
  }

  return `${challenge.seed}${result ? ` | ${formatDailyResult(result)}` : " | Pendiente"}`;
}

function formatWeeklyResult(result) {
  return `${result.stars} estrellas, ${result.cards} cartas, ${result.moves} ${result.moves === 1 ? "mov" : "movs"}`;
}

function formatWeeklyRecord(result) {
  return `${result.stars} estrellas | ${result.cards} cartas | ${result.moves} ${result.moves === 1 ? "mov" : "movs"} | ${formatDuration(result.elapsedMs)}`;
}

function formatMoves(moves) {
  return `${moves} ${moves === 1 ? "mov" : "movs"}`;
}

function formatResets(resets) {
  return `${resets} ${resets === 1 ? "reinicio" : "reinicios"}`;
}

function renderStreakFlame(streak) {
  return `
    <span class="streak-flame ${streak > 0 ? "streak-flame--active" : ""}" aria-hidden="true">
      <span></span>
    </span>
  `;
}

function renderDailyStars(stars) {
  return Array.from({ length: 3 }, (_, index) => {
    const filled = index < stars;
    return `<span class="daily-star ${filled ? "daily-star--filled" : ""}">&#9733;</span>`;
  }).join("");
}

function getTowerCompletedCount(progress) {
  return TOWER_LEVELS.filter((level) => getTowerLevelResult(progress, level.id)).length;
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.round(Number(ms ?? 0) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes <= 0) {
    return `${seconds}s`;
  }

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatCards(cards) {
  return `${cards} ${cards === 1 ? "carta" : "cartas"}`;
}

function formatEfficiency(efficiency = 1) {
  return `${Math.round(Math.max(0, Number(efficiency ?? 0)) * 100)}%`;
}

function getModeItem(modeId) {
  return MODE_ITEMS.find((mode) => mode.id === modeId) ?? MODE_ITEMS[0];
}

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
