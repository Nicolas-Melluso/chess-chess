import { allCells, coordFromIndex, pieceAt } from "../game/board.js";
import { ACTION_TYPES, isCardActionType } from "../game/actions.js";
import { PIECE_BY_ID } from "../game/constants.js";
import {
  WEEKLY_CHALLENGE_TYPE,
  getDailyChallenge,
  getWeeklyChallenge
} from "../game/modes/daily.js";
import { MODE_IDS } from "../game/modes/registry.js";
import { getTimeAttackDuration } from "../game/modes/timeAttack.js";
import { getTutorialLesson, TUTORIAL_LESSONS } from "../game/modes/tutorial.js";
import {
  getDailyChallengeResult,
  getInfiniteSummary,
  getNextTowerLevelId,
  getTimeAttackRecords,
  getTowerLevelResult,
  getWeeklyChallengeResult
} from "../game/progress.js";
import { replayCard } from "../game/replay.js";
import { currentTargetLayout } from "../game/state.js";
import {
  IDENTITY_TRANSFORM,
  cloneTransform,
  transformLabel,
  transformLayout
} from "../game/transforms.js";
import { renderAudioControl } from "./audioControls.js";
import { icon } from "./icons.js";
import { renderPieceSprite } from "./pieceSprites.js";

const EXPLORATION_MODE_ID = MODE_IDS.EXPLORATION ?? "exploration";

export function renderGame(root, state, options = {}) {
  const cardTransition = options.cardTransition ?? null;
  const selectedReviewCard = getSelectedReviewCard(state, options.selectedReviewCardNumber);
  const selectedReview = selectedReviewCard
    ? createSelectedReview(selectedReviewCard, options.selectedReviewStepNumber)
    : null;
  const isReviewing = Boolean(selectedReview);
  const transitionPhase = options.transitionPhase ?? "idle";
  const headingCardNumber = cardTransition?.incomingCardNumber ?? state.currentCardNumber;
  const hudState = getHudState(state, selectedReview);
  const headingTransform = cardTransition
    ? transformLabel(cardTransition.incomingTransform)
    : transformLabel(state.targetTransform);
  const targetCardNumber = selectedReview?.cardNumber ?? headingCardNumber;
  const targetTransformLabel = selectedReview
    ? transformLabel(selectedReview.targetTransform)
    : headingTransform;
  const displayPhase = isReviewing ? "review" : transitionPhase;
  const isFinished = isRunFinished(state);
  const tutorialFocus = getTutorialFocus(state, selectedReview, transitionPhase);
  const progress = options.progress ?? null;
  const audioSettings = options.audioSettings ?? {};

  root.innerHTML = `
    <main class="app-shell app-shell--${transitionPhase} ${isFinished ? "app-shell--finished" : ""} ${tutorialFocus ? "app-shell--tutorial-focus" : ""}">
      <header class="top-bar ${tutorialFocus ? "tutorial-muted" : ""}">
        <div class="brand-lockup">
          <span class="brand-mark">3x3</span>
          <h1>Chess Chess</h1>
        </div>
        <div class="top-actions">
          <button
            class="mode-nav-button"
            data-menu-action="home"
            type="button"
            title="Modos"
            aria-label="Modos"
          >
            ${icon("map")}
            <span>Modos</span>
          </button>
          ${renderAudioControl(audioSettings)}
        </div>
        <div class="hud-panel">
          <div class="score-strip" aria-label="Marcador">
            ${renderScore("Movimientos", hudState.moves)}
            ${renderScore("Meta", formatMoves(hudState.starTargets.three))}
            ${renderScore("Carta", hudState.cardNumber)}
            ${renderScore("Completadas", hudState.completedCards)}
            ${renderScore("Reinicios", hudState.resets)}
          </div>
          ${renderStarTargets(hudState.starTargets, hudState.moves)}
          ${renderModeInfo(state, progress)}
        </div>
      </header>

      ${state.solved && !isReviewing ? renderCompletionNotice(state, hudState.starTargets) : ""}
      ${state.failed && !isReviewing ? renderFailureNotice(state) : ""}
      ${isFinished && !isReviewing ? renderRunSummary(state, progress) : ""}

      <section class="game-layout">
        ${renderHistoryPanel(state, selectedReview, tutorialFocus)}
        <div class="center-column">
          ${renderTutorialGuide(state, selectedReview)}
          <section class="play-layout">
            <section class="target-panel target-panel--${displayPhase} ${getTutorialTargetPanelClass(tutorialFocus)}" aria-label="Carta objetivo">
              <div class="section-heading">
                <span>Carta ${targetCardNumber}</span>
                <strong>${targetTransformLabel}</strong>
              </div>
              <div class="deck-stack deck-stack--${displayPhase} ${tutorialFocus?.target ? "is-tutorial-focus-surface" : ""}">
                ${renderDeckContent(state, cardTransition, selectedReview)}
              </div>
              ${renderTargetControls(state, selectedReview, tutorialFocus)}
            </section>

            <section class="board-panel ${isReviewing ? "board-panel--review" : ""} ${getTutorialBoardPanelClass(tutorialFocus)}" aria-label="${isReviewing ? "Tablero del historial" : "Tablero de juego"}">
              <div class="section-heading">
                <span>Tablero</span>
                <strong>${isReviewing ? getReviewBoardStatus(selectedReview) : isFinished ? "Finalizada" : state.solved ? "Completada" : state.status}</strong>
              </div>
              ${isReviewing ? renderReviewBoard(selectedReview) : renderBoard(state, tutorialFocus)}
            </section>
          </section>

          ${isReviewing ? "" : renderRoundActions(state, tutorialFocus)}
        </div>
        ${renderMovePanel(state, selectedReview, tutorialFocus)}
      </section>
    </main>
  `;
}

function renderDeckContent(state, cardTransition, selectedReview) {
  if (selectedReview) {
    return renderMiniBoard(
      selectedReview.targetLayout,
      "target",
      { review: true, replayFocus: isCardActionType(selectedReview.activeAction?.type) }
    );
  }

  if (!cardTransition) {
    return renderMiniBoard(currentTargetLayout(state), "target");
  }

  return `
    <div class="dealt-card dealt-card--incoming">
      ${renderMiniBoard(cardTransition.incomingLayout, "target")}
    </div>
    <div class="dealt-card dealt-card--outgoing">
      ${renderMiniBoard(cardTransition.outgoingLayout, "target")}
    </div>
  `;
}

function renderTargetControls(state, selectedReview, tutorialFocus = null) {
  if (selectedReview) {
    return `
      <button
        class="review-retry"
        data-review-retry="${selectedReview.cardNumber}"
        type="button"
        title="Intentar mejorar resultado"
        aria-label="Intentar mejorar resultado"
        ${selectedReview.initialBoard ? "" : "disabled"}
      >
        ${icon("reset")}
        <span>Intentar mejorar resultado</span>
      </button>
    `;
  }

  return `
    <div class="target-actions">
      ${renderTutorialActionButton(state, tutorialFocus, "rotateCCW", "-90", "Rotar carta -90 grados")}
      ${renderTutorialActionButton(state, tutorialFocus, "rotateCW", "+90", "Rotar carta +90 grados")}
      ${renderTutorialActionButton(state, tutorialFocus, "flipH", "H", "Voltear horizontal")}
      ${renderTutorialActionButton(state, tutorialFocus, "flipV", "V", "Voltear vertical")}
    </div>
  `;
}

function renderRoundActions(state, tutorialFocus = null) {
  const finished = isRunFinished(state);
  const tutorialLocked = Boolean(tutorialFocus);
  const isInfinite = state.modeId === MODE_IDS.INFINITE;
  const canFinishInfinite = isInfinite && hasInfiniteRunProgress(state);
  const actionClasses = [
    "round-actions",
    isInfinite ? "round-actions--infinite" : "",
    tutorialLocked ? "tutorial-muted" : ""
  ].filter(Boolean).join(" ");

  return `
    <nav class="${actionClasses}" aria-label="Acciones de mano">
      ${renderActionButton("undo", "Deshacer", "Deshacer", tutorialLocked || state.history.length === 0 || state.solved || finished)}
      ${renderActionButton("reset", "Reiniciar", "Reiniciar carta", tutorialLocked || state.solved || finished)}
      ${isInfinite ? renderActionButton("finish", "Finalizar", "Finalizar run", tutorialLocked || state.solved || finished || !canFinishInfinite, "action-button--finish") : ""}
      ${renderActionButton("new", "Nueva", "Nueva partida", tutorialLocked)}
    </nav>
  `;
}

function renderCompletionNotice(state, starTargets) {
  const result = state.currentCardResult ?? {
    stars: state.moves <= starTargets.three ? 3 : 0,
    secretPurple: state.moves < starTargets.three
  };
  const resultLabel = result.secretPurple
    ? "Estrella morada secreta"
    : result.stars > 0
      ? `${result.stars} estrellas`
      : "Sin estrellas";
  const noticeClass = result.secretPurple
    ? "completion-notice completion-notice--secret"
    : "completion-notice";

  return `
    <div class="${noticeClass}" role="status" aria-live="polite">
      <strong>Carta ${state.currentCardNumber} completada</strong>
      <span>${resultLabel} en ${formatMoves(state.moves)}. Perfecta: ${formatMoves(starTargets.three)}</span>
    </div>
  `;
}

function renderFailureNotice(state) {
  return `
    <div class="failure-notice" role="status" aria-live="polite">
      <strong>Sin movimientos</strong>
      <span>Usaste ${formatMoves(state.moves)} de ${formatMoves(state.moveLimit)}. Podes deshacer o reiniciar.</span>
    </div>
  `;
}

function renderRunSummary(state, progress = null) {
  const run = state.run ?? {};
  const finishReason = run.finishReason ?? "Finalizada";
  const isTutorial = state.modeId === MODE_IDS.TUTORIAL;
  const isInfinite = state.modeId === MODE_IDS.INFINITE;
  const isTimeAttack = state.modeId === MODE_IDS.TIME_ATTACK;
  const isDaily = state.modeId === MODE_IDS.DAILY;
  const isTower = state.modeId === MODE_IDS.TOWER;
  const isExploration = state.modeId === EXPLORATION_MODE_ID;
  const isWeekly = isDaily && run.challengeType === WEEKLY_CHALLENGE_TYPE;
  const dailyChallenge = isDaily
    ? isWeekly
      ? getWeeklyChallenge(run.challengeId)
      : getDailyChallenge(run.challengeId)
    : null;
  const summaryTitle = isTutorial
    ? "Tutorial completado"
    : isInfinite
      ? "Run infinita finalizada"
      : isTimeAttack
        ? "Tiempo terminado"
        : isDaily
          ? `${dailyChallenge.title} completado`
          : isTower
            ? `${run.levelLabel ?? "Nivel"}: ${run.levelTitle ?? "Torre"} completado`
            : isExploration
              ? "Cofre resuelto"
              : finishReason;

  return `
    <section class="run-summary ${isTutorial ? "run-summary--tutorial" : ""} ${isInfinite ? "run-summary--infinite" : ""} ${isTimeAttack ? "run-summary--time" : ""} ${isDaily ? "run-summary--daily" : ""} ${isTower ? "run-summary--tower" : ""} ${isExploration ? "run-summary--exploration" : ""}" aria-label="Resumen de run">
      <div class="run-summary__headline">
        <span>${isTimeAttack ? "Registro final" : isInfinite ? "Resumen infinito" : isDaily ? (isWeekly ? "Weekly Challenge" : "Archivo Daily") : isTower ? "Piso completado" : isExploration ? "Exploracion" : state.modeLabel}</span>
        <strong>${summaryTitle}</strong>
        ${isTutorial ? "<p>Ya podes seguir con una partida real, probar niveles o repetir la practica.</p>" : ""}
        ${isInfinite ? `<p>${formatInfiniteRunResult(run)}. ${formatInfiniteRecordNote(run, progress)}</p>` : ""}
        ${isTimeAttack ? `<p>${formatTimeAttackResult(run)}. ${formatTimeAttackRecordNote(run, progress)}</p>` : ""}
        ${isDaily ? `<p>${formatDailyRunResult(run)}. ${formatDailyRecordNote(run, progress)}</p>` : ""}
        ${isTower ? `<p>${formatTowerRunResult(run)}. ${formatTowerRecordNote(run, progress)}</p>` : ""}
        ${isExploration ? `<p>${formatExplorationRunResult(run)}. Las estrellas definen la calidad del loot al volver al mapa.</p>` : ""}
      </div>
      ${isTutorial ? renderTutorialCompleteActions() : ""}
      ${isInfinite ? renderInfiniteCompleteActions() : ""}
      ${isTimeAttack ? renderTimeAttackCompleteActions() : ""}
      ${isDaily ? renderDailyCompleteActions() : ""}
      ${isTower ? renderTowerCompleteActions(run) : ""}
      ${isExploration ? renderExplorationCompleteActions() : ""}
      ${renderRunOutcome(state, progress)}
      ${isInfinite ? renderInfiniteFormalStats(run) : renderBasicRunStats(run, state)}
    </section>
  `;
}

function renderRunOutcome(state, progress = null) {
  const outcome = getRunOutcome(state, progress);

  return `
    <div class="run-summary__outcome" aria-label="Lectura rapida de la run">
      ${renderRunOutcomeCard("Resultado", outcome.result, "result")}
      ${renderRunOutcomeCard("Record", outcome.record, "record")}
      ${renderRunOutcomeCard("Siguiente", outcome.next, "next")}
    </div>
  `;
}

function renderRunOutcomeCard(label, value, type) {
  return `
    <span class="run-summary__outcome-card run-summary__outcome-card--${type}">
      <small>${label}</small>
      <strong>${value}</strong>
    </span>
  `;
}

function getRunOutcome(state, progress = null) {
  const run = state.run ?? {};

  if (state.modeId === MODE_IDS.TUTORIAL) {
    return {
      result: `${TUTORIAL_LESSONS.length} lecciones`,
      record: "Practica completa",
      next: "Infinito o Torre"
    };
  }

  if (state.modeId === MODE_IDS.INFINITE) {
    return {
      result: `${formatCards(run.completedCards ?? 0)} | ${run.totalStars ?? 0} estrellas`,
      record: formatInfiniteOutcomeRecord(run, progress),
      next: "Nueva run"
    };
  }

  if (state.modeId === MODE_IDS.TIME_ATTACK) {
    return {
      result: `${formatCards(run.completedCards ?? 0)} | ${run.totalStars ?? 0} estrellas`,
      record: formatTimeAttackOutcomeRecord(run, progress),
      next: "Intentar de nuevo"
    };
  }

  if (state.modeId === MODE_IDS.DAILY) {
    return {
      result: `${run.totalStars ?? 0} estrellas | ${formatMoves(run.totalMoves ?? 0)}`,
      record: formatDailyOutcomeRecord(run, progress),
      next: "Siguiente pendiente"
    };
  }

  if (state.modeId === MODE_IDS.TOWER) {
    return {
      result: `${run.totalStars ?? 0} estrellas | ${formatMoves(run.totalMoves ?? 0)}`,
      record: formatTowerOutcomeRecord(run, progress),
      next: getNextTowerLevelId(run.levelId) ? "Siguiente nivel" : "Repetir cumbre"
    };
  }

  if (state.modeId === EXPLORATION_MODE_ID) {
    return {
      result: `${run.totalStars ?? 0} estrellas | ${formatMoves(run.totalMoves ?? 0)}`,
      record: (run.totalStars ?? 0) > 0 ? "Loot disponible" : "Pierde vida",
      next: "Volver al mapa"
    };
  }

  return {
    result: "Run cerrada",
    record: "Sin registro",
    next: "Ver modos"
  };
}

function renderBasicRunStats(run = {}, state = {}) {
  return `
    <div class="run-summary__stats">
      <span>${run.completedCards ?? state.completedCards} cartas</span>
      <span>${run.totalStars ?? 0} estrellas</span>
      <span>${formatMoves(run.totalMoves ?? 0)}</span>
      <span>${formatResets(run.totalResets ?? 0)}</span>
    </div>
  `;
}

function renderInfiniteFormalStats(run = {}) {
  const cards = run.completedCards ?? 0;
  const stars = run.totalStars ?? 0;
  const moves = run.totalMoves ?? 0;
  const resets = run.totalResets ?? 0;
  const perfectCards = run.perfectCards ?? 0;
  const bestPerfectStreak = run.bestPerfectStreak ?? 0;

  return `
    <div class="run-summary__stats run-summary__stats--formal">
      <span><strong>${cards}</strong><small>Cartas resueltas</small></span>
      <span><strong>${stars}</strong><small>Estrellas totales</small></span>
      <span><strong>${formatEfficiency(run.averageEfficiency)}</strong><small>Eficiencia media</small></span>
      <span><strong>${perfectCards}</strong><small>Cartas perfectas</small></span>
      <span><strong>${bestPerfectStreak}</strong><small>Mejor racha perfecta</small></span>
      <span><strong>${formatMoves(moves)}</strong><small>Movimientos totales</small></span>
      <span><strong>${formatResets(resets)}</strong><small>Reinicios usados</small></span>
      <span><strong>${run.seed ?? "Sin seed"}</strong><small>Seed de la run</small></span>
    </div>
  `;
}

function formatDailyRunResult(run = {}) {
  const stars = run.totalStars ?? 0;
  const moves = run.totalMoves ?? 0;
  const resets = run.totalResets ?? 0;

  return `${stars} estrellas, ${formatMoves(moves)} y ${formatResets(resets)}`;
}

function formatDailyRecordNote(run = {}, progress = null) {
  const isWeekly = run.challengeType === WEEKLY_CHALLENGE_TYPE;
  const result = isWeekly
    ? getWeeklyChallengeResult(progress, run.challengeId)
    : getDailyChallengeResult(progress, run.challengeId);

  if (!result) {
    return `Tu marca queda lista para guardarse en ${isWeekly ? "esta semana" : "este dia"}.`;
  }

  const runStars = run.totalStars ?? 0;
  const runMoves = run.totalMoves ?? 0;
  const runResets = run.totalResets ?? 0;
  const isCurrentBest = isWeekly
    ? result.stars === runStars &&
      result.cards === (run.completedCards ?? 0) &&
      result.moves === runMoves &&
      result.resets === runResets
    : result.stars === runStars &&
      result.moves === runMoves &&
      result.resets === runResets;

  if (isCurrentBest) {
    return `Mejor marca guardada para ${isWeekly ? "esta semana" : "este dia"}.`;
  }

  if (isWeekly) {
    return `Tu mejor sigue siendo ${result.stars} estrellas, ${formatCards(result.cards)} y ${formatMoves(result.moves)}.`;
  }

  return `Tu mejor sigue siendo ${result.stars} estrellas, ${formatMoves(result.moves)} y ${formatDuration(result.elapsedMs)}.`;
}

function formatDailyOutcomeRecord(run = {}, progress = null) {
  const isWeekly = run.challengeType === WEEKLY_CHALLENGE_TYPE;
  const result = isWeekly
    ? getWeeklyChallengeResult(progress, run.challengeId)
    : getDailyChallengeResult(progress, run.challengeId);

  if (!result) {
    return isWeekly ? "Lista semanal" : "Lista diaria";
  }

  const runStars = run.totalStars ?? 0;
  const runMoves = run.totalMoves ?? 0;
  const runResets = run.totalResets ?? 0;
  const isCurrentBest = isWeekly
    ? result.stars === runStars &&
      result.cards === (run.completedCards ?? 0) &&
      result.moves === runMoves &&
      result.resets === runResets
    : result.stars === runStars &&
      result.moves === runMoves &&
      result.resets === runResets;

  if (isCurrentBest) {
    return "Mejor guardada";
  }

  return `${result.stars} estrellas`;
}

function formatTimeAttackResult(run = {}) {
  const cards = run.completedCards ?? 0;
  const stars = run.totalStars ?? 0;
  const moves = run.totalMoves ?? 0;
  const resets = run.totalResets ?? 0;

  return `${cards} cartas, ${stars} estrellas, ${formatMoves(moves)} y ${formatResets(resets)}`;
}

function formatTimeAttackRecordNote(run = {}, progress = null) {
  const records = getTimeAttackRecords(progress);
  const durationKey = String(run.durationSeconds ?? 0);
  const bestRun = records.durations[durationKey]?.bestRun ?? null;

  if (!bestRun) {
    return "Este cierre queda listo para guardarse como record local.";
  }

  if (
    bestRun.cards === (run.completedCards ?? 0) &&
    bestRun.stars === (run.totalStars ?? 0) &&
    bestRun.moves === (run.totalMoves ?? 0) &&
    bestRun.resets === (run.totalResets ?? 0)
  ) {
    return "Nuevo mejor record local de esta duracion.";
  }

  return `Mejor local: ${formatCards(bestRun.cards)}, ${bestRun.stars} estrellas y ${formatEfficiency(bestRun.averageEfficiency)}.`;
}

function formatTimeAttackOutcomeRecord(run = {}, progress = null) {
  const records = getTimeAttackRecords(progress);
  const durationKey = String(run.durationSeconds ?? 0);
  const bestRun = records.durations[durationKey]?.bestRun ?? null;

  if (!bestRun) {
    return "Listo para guardar";
  }

  if (
    bestRun.cards === (run.completedCards ?? 0) &&
    bestRun.stars === (run.totalStars ?? 0) &&
    bestRun.moves === (run.totalMoves ?? 0) &&
    bestRun.resets === (run.totalResets ?? 0)
  ) {
    return "Nuevo record";
  }

  return `${formatCards(bestRun.cards)} | ${bestRun.stars} estrellas`;
}

function formatTowerRunResult(run = {}) {
  const stars = run.totalStars ?? 0;
  const moves = run.totalMoves ?? 0;
  const resets = run.totalResets ?? 0;

  return `${stars} estrellas, ${formatMoves(moves)} y ${formatResets(resets)}`;
}

function formatExplorationRunResult(run = {}) {
  const stars = run.totalStars ?? 0;
  const moves = run.totalMoves ?? 0;
  const resets = run.totalResets ?? 0;
  const result = stars > 0 ? `${stars} estrellas` : "sin estrellas";

  return `Cofre ${run.chestId ?? "explorado"} cerrado con ${result}, ${formatMoves(moves)} y ${formatResets(resets)}`;
}

function formatTowerRecordNote(run = {}, progress = null) {
  const result = getTowerLevelResult(progress, run.levelId);

  if (!result) {
    return "Este resultado queda listo para guardarse en la torre.";
  }

  const isCurrentBest =
    result.stars === (run.totalStars ?? 0) &&
    result.moves === (run.totalMoves ?? 0) &&
    result.resets === (run.totalResets ?? 0);

  if (isCurrentBest) {
    return "Mejor marca del nivel actualizada.";
  }

  return `Mejor del nivel: ${result.stars} estrellas, ${formatMoves(result.moves)} y ${formatResets(result.resets)}.`;
}

function formatTowerOutcomeRecord(run = {}, progress = null) {
  const result = getTowerLevelResult(progress, run.levelId);

  if (!result) {
    return "Listo para torre";
  }

  const isCurrentBest =
    result.stars === (run.totalStars ?? 0) &&
    result.moves === (run.totalMoves ?? 0) &&
    result.resets === (run.totalResets ?? 0);

  if (isCurrentBest) {
    return "Mejor nivel";
  }

  return `${result.stars} estrellas | ${formatMoves(result.moves)}`;
}

function formatInfiniteRunResult(run = {}) {
  const cards = run.completedCards ?? 0;
  const stars = run.totalStars ?? 0;
  const moves = run.totalMoves ?? 0;
  const perfectCards = run.perfectCards ?? 0;

  return `${formatCards(cards)}, ${stars} estrellas, ${formatMoves(moves)}, ${formatPerfectCards(perfectCards)} y ${formatEfficiency(run.averageEfficiency)} de eficiencia media`;
}

function formatInfiniteRecordNote(run = {}, progress = null) {
  const summary = getInfiniteSummary(progress);
  const bestRun = summary.bestRun;

  if (!bestRun) {
    return "Este cierre queda listo para guardarse como registro local.";
  }

  if (
    (bestRun.seed || "") === (run.seed || "") &&
    bestRun.cards === (run.completedCards ?? 0) &&
    bestRun.stars === (run.totalStars ?? 0) &&
    bestRun.moves === (run.totalMoves ?? 0)
  ) {
    return "Nuevo mejor registro local.";
  }

  return `Mejor local: ${formatCards(bestRun.cards)}, ${bestRun.stars} estrellas y ${formatEfficiency(bestRun.averageEfficiency)}.`;
}

function formatInfiniteOutcomeRecord(run = {}, progress = null) {
  const summary = getInfiniteSummary(progress);
  const bestRun = summary.bestRun;

  if (!bestRun) {
    return "Listo para guardar";
  }

  if (
    (bestRun.seed || "") === (run.seed || "") &&
    bestRun.cards === (run.completedCards ?? 0) &&
    bestRun.stars === (run.totalStars ?? 0) &&
    bestRun.moves === (run.totalMoves ?? 0)
  ) {
    return "Nuevo mejor";
  }

  return `${formatCards(bestRun.cards)} | ${bestRun.stars} estrellas`;
}

function renderTutorialCompleteActions() {
  return `
    <div class="tutorial-complete-actions" aria-label="Siguientes pasos">
      <button class="tutorial-complete-button tutorial-complete-button--primary" data-menu-action="start-infinite" type="button">
        ${icon("infinite")}
        <span>Nueva partida infinita</span>
      </button>
      <button class="tutorial-complete-button" data-menu-action="start-tower" type="button">
        ${icon("map")}
        <span>Probar Torre</span>
      </button>
      <button class="tutorial-complete-button" data-menu-action="restart-tutorial" type="button">
        ${icon("tutorial")}
        <span>Repetir tutorial</span>
      </button>
      <button class="tutorial-complete-button" data-menu-action="home" type="button">
        ${icon("map")}
        <span>Ver modos</span>
      </button>
    </div>
  `;
}

function renderInfiniteCompleteActions() {
  return `
    <div class="infinite-complete-actions" aria-label="Acciones de infinito">
      <button class="infinite-complete-button infinite-complete-button--primary" data-menu-action="start-infinite" type="button">
        ${icon("infinite")}
        <span>Nueva partida infinita</span>
      </button>
      <button class="infinite-complete-button" data-menu-action="home" type="button">
        ${icon("map")}
        <span>Ver modos</span>
      </button>
    </div>
  `;
}

function renderTimeAttackCompleteActions() {
  return `
    <div class="time-complete-actions" aria-label="Acciones de contra reloj">
      <button class="time-complete-button time-complete-button--primary" data-menu-action="restart-time-attack" type="button">
        ${icon("clock")}
        <span>Intentar de nuevo</span>
      </button>
      <button class="time-complete-button" data-menu-action="home" type="button">
        ${icon("map")}
        <span>Cambiar modo</span>
      </button>
    </div>
  `;
}

function renderDailyCompleteActions() {
  return `
    <div class="daily-complete-actions" aria-label="Acciones daily">
      <button class="daily-complete-button daily-complete-button--primary" data-menu-action="start-next-daily" type="button">
        ${icon("calendar")}
        <span>Siguiente pendiente</span>
      </button>
      <button class="daily-complete-button" data-menu-action="restart-daily" type="button">
        ${icon("reset")}
        <span>Reintentar este dia</span>
      </button>
      <button class="daily-complete-button" data-menu-action="home" type="button">
        ${icon("map")}
        <span>Ver archivo</span>
      </button>
    </div>
  `;
}

function renderTowerCompleteActions(run = {}) {
  const hasNextLevel = Boolean(getNextTowerLevelId(run.levelId));

  return `
    <div class="tower-complete-actions" aria-label="Acciones de torre">
      <button class="tower-complete-button tower-complete-button--primary" data-menu-action="start-tower" type="button">
        ${icon("map")}
        <span>${hasNextLevel ? "Siguiente nivel" : "Repetir cumbre"}</span>
      </button>
      <button class="tower-complete-button" data-menu-action="restart-tower-level" type="button">
        ${icon("reset")}
        <span>Reintentar nivel</span>
      </button>
      <button class="tower-complete-button" data-menu-action="open-tower" type="button">
        ${icon("map")}
        <span>Ver torre</span>
      </button>
    </div>
  `;
}

function renderExplorationCompleteActions() {
  return `
    <div class="exploration-complete-actions" aria-label="Acciones de exploracion">
      <button class="exploration-complete-button exploration-complete-button--primary" data-menu-action="return-exploration" type="button">
        ${icon("compass")}
        <span>Volver al mapa</span>
      </button>
      <button class="exploration-complete-button" data-menu-action="new-exploration" type="button">
        ${icon("shuffle")}
        <span>Nueva expedicion</span>
      </button>
    </div>
  `;
}

function renderScore(label, value) {
  return `
    <span class="score-pill">
      <span>${label}</span>
      <strong>${value}</strong>
    </span>
  `;
}

function renderModeInfo(state, progress = null) {
  if (state.modeId === MODE_IDS.TIME_ATTACK) {
    const duration = getTimeAttackDuration(state.run?.durationSeconds);
    const remainingMs = state.run?.status === "finished"
      ? 0
      : Math.max(0, (state.run?.deadlineAt ?? Date.now()) - Date.now());
    const durationMs = Math.max(1, duration.seconds * 1000);
    const remainingRatio = Math.max(0, Math.min(1, remainingMs / durationMs));
    const toneClass = getTimeToneClass(remainingMs);

    return `
      <div class="mode-info mode-info--time ${toneClass}" data-time-panel>
        <span>${icon("clock")} Contra reloj</span>
        <strong data-time-remaining>${formatClock(remainingMs)}</strong>
        <small>${state.run?.status === "finished" ? "Tiempo finalizado" : `${duration.label} | ${state.run?.completedCards ?? 0} cartas`}</small>
        <span class="time-progress" aria-hidden="true">
          <span data-time-progress style="transform: scaleX(${remainingRatio})"></span>
        </span>
      </div>
    `;
  }

  if (state.modeId === MODE_IDS.DAILY) {
    const isWeekly = state.run?.challengeType === WEEKLY_CHALLENGE_TYPE;
    const challenge = isWeekly
      ? getWeeklyChallenge(state.run?.challengeId)
      : getDailyChallenge(state.run?.challengeId);
    const result = isWeekly
      ? getWeeklyChallengeResult(progress, challenge.id)
      : getDailyChallengeResult(progress, challenge.id);
    const resultLabel = isWeekly
      ? result
        ? `Tu mejor: ${result.stars} estrellas | ${result.cards} cartas | ${formatMoves(result.moves)}`
        : `${challenge.seed} | Sin completar`
      : result
        ? `Tu mejor: ${result.stars} estrellas | ${formatMoves(result.moves)} | ${formatDuration(result.elapsedMs)}`
        : `${challenge.seed} | Sin completar`;

    return `
      <div class="mode-info mode-info--daily">
        <span>${icon("calendar")} ${isWeekly ? "Weekly actual" : "Daily actual"}</span>
        <strong>${challenge.title}</strong>
        <small>${resultLabel}</small>
      </div>
    `;
  }

  if (state.modeId === MODE_IDS.TOWER) {
    return `
      <div class="mode-info mode-info--tower">
        <span>${icon("map")} ${state.run?.levelLabel ?? "Nivel"}</span>
        <strong>${state.run?.levelTitle ?? "Torre"}</strong>
        <small>Limite ${formatMoves(state.moveLimit ?? state.starTargets.one)}</small>
      </div>
    `;
  }

  if (state.modeId === MODE_IDS.TUTORIAL) {
    return `
      <div class="mode-info mode-info--tutorial">
        <span>${icon("tutorial")} Tutorial</span>
        <strong>${Math.min(state.currentCardNumber, TUTORIAL_LESSONS.length)}/${TUTORIAL_LESSONS.length}</strong>
        <small>Practica guiada</small>
      </div>
    `;
  }

  if (state.modeId === EXPLORATION_MODE_ID) {
    return `
      <div class="mode-info mode-info--exploration">
        <span>${icon("compass")} Exploracion</span>
        <strong>${state.run?.chestId ?? "Cofre"}</strong>
        <small>Una carta | loot segun estrellas</small>
      </div>
    `;
  }

  const infiniteSummary = getInfiniteSummary(progress);
  const infiniteBest = infiniteSummary.bestRun;

  return `
    <div class="mode-info mode-info--infinite">
      <span>${icon("infinite")} Infinito</span>
      <strong>${state.seed ?? "Sin seed"}</strong>
      <small>${infiniteBest ? `Mejor local: ${formatCards(infiniteBest.cards)} | ${infiniteBest.stars} estrellas | ${formatEfficiency(infiniteBest.averageEfficiency)}` : "Run libre"}</small>
    </div>
  `;
}

function getTimeToneClass(remainingMs) {
  if (remainingMs <= 10000) {
    return "mode-info--time-danger";
  }

  if (remainingMs <= 30000) {
    return "mode-info--time-warning";
  }

  return "";
}

function renderTutorialGuide(state, selectedReviewCard) {
  if (state.modeId !== MODE_IDS.TUTORIAL || selectedReviewCard || isRunFinished(state)) {
    return "";
  }

  const lesson = getTutorialLesson(state.currentCardNumber);

  return `
    <section class="tutorial-guide" aria-label="Guia del tutorial">
      <span>${lesson.eyebrow}</span>
      <strong>${lesson.title}</strong>
      <p>${lesson.body}</p>
      <small>${lesson.goal}</small>
    </section>
  `;
}

function renderHistoryPanel(state, selectedReviewCard, tutorialFocus = null) {
  const completedHistory = state.completedHistory ?? [];

  return `
    <aside class="side-panel history-panel ${tutorialFocus ? "tutorial-muted" : ""}" aria-label="Historial de cartas">
      <div class="section-heading">
        <span>Historial</span>
        <strong>${completedHistory.length}</strong>
      </div>
      <div class="history-list">
        ${
          completedHistory.length === 0
            ? '<p class="empty-state">Las cartas completadas van a aparecer aca.</p>'
            : [...completedHistory]
                .reverse()
                .map((card) => renderHistoryCard(card, selectedReviewCard))
                .join("")
        }
      </div>
    </aside>
  `;
}

function renderHistoryCard(card, selectedReviewCard) {
  const isSelected = selectedReviewCard?.cardNumber === card.cardNumber;
  const resultClass = card.secretPurple ? "history-card--secret" : "";

  return `
    <button
      class="history-card ${resultClass} ${isSelected ? "history-card--active" : ""}"
      data-review-card="${card.cardNumber}"
      type="button"
    >
      <span class="history-card__top">
        <strong>Carta ${card.cardNumber}</strong>
        <span>${formatMoves(card.moves)}</span>
      </span>
      <span class="history-card__stars" aria-label="${card.stars} estrellas">
        ${card.secretPurple ? '<span class="secret-star">&#9733;</span>' : renderStars(card.stars)}
      </span>
      <span class="history-card__meta">Meta ${formatMoves(card.starTargets.three)} | ${formatResets(card.resets ?? 0)}</span>
    </button>
  `;
}

function renderMovePanel(state, selectedReview, tutorialFocus = null) {
  const isReviewing = Boolean(selectedReview);
  const moveLog = isReviewing ? selectedReview.moveLog ?? [] : state.moveLog ?? [];
  const title = isReviewing ? `Carta ${selectedReview.cardNumber}` : "Pasos";
  const status = isReviewing ? "Repaso" : `${moveLog.length}`;

  return `
    <aside class="side-panel move-panel ${tutorialFocus ? "tutorial-muted" : ""}" aria-label="Lista de movimientos">
      <div class="section-heading">
        <span>${title}</span>
        <strong>${status}</strong>
      </div>
      ${
        isReviewing
          ? '<button class="review-clear" data-review-clear="true" type="button">Volver a la actual</button>'
          : ""
      }
      ${isReviewing ? renderReplayControls(selectedReview) : ""}
      ${renderMoveList(moveLog, isReviewing, selectedReview?.stepIndex ?? 0)}
    </aside>
  `;
}

function renderReplayControls(review) {
  const stepCount = review.stepCount;
  const stepIndex = review.stepIndex;
  const canGoBack = stepIndex > 0;
  const canGoForward = stepIndex < stepCount;
  const activeMove = review.activeMove;
  const activeDetail = activeMove
    ? describeMove(activeMove)
    : {
        title: "Inicio",
        detail: "Estado original"
      };

  return `
    <section class="replay-controls" aria-label="Controles de replay">
      <div class="replay-controls__status">
        <span>Replay visual</span>
        <strong>${stepIndex}/${stepCount}</strong>
        <small>${activeDetail.title} | ${activeDetail.detail}</small>
      </div>
      <div class="replay-controls__buttons">
        <button class="replay-control-button" data-review-step="0" type="button" ${stepIndex === 0 ? "disabled" : ""}>Inicio</button>
        <button class="replay-control-button" data-review-step-prev="true" type="button" ${canGoBack ? "" : "disabled"}>Anterior</button>
        <button class="replay-control-button" data-review-step-next="true" type="button" ${canGoForward ? "" : "disabled"}>Siguiente</button>
        <button class="replay-control-button" data-review-step="${stepCount}" type="button" ${stepIndex === stepCount ? "disabled" : ""}>Final</button>
      </div>
      <div class="replay-timeline" aria-label="Linea de tiempo del replay">
        ${Array.from({ length: stepCount + 1 }, (_, index) => `
          <button
            class="replay-tick ${index === stepIndex ? "replay-tick--active" : ""} ${index < stepIndex ? "replay-tick--past" : ""}"
            data-review-step="${index}"
            type="button"
            aria-label="${index === 0 ? "Inicio" : `Paso ${index}`}"
            ${index === stepIndex ? "disabled" : ""}
          >
            <span>${index}</span>
          </button>
        `).join("")}
      </div>
    </section>
  `;
}

function renderMoveList(moveLog, isReviewing, activeStep = 0) {
  if (moveLog.length === 0) {
    return `
      <p class="empty-state">
        ${isReviewing ? "Esta carta no tiene pasos registrados." : "Tus pasos de esta carta van a aparecer aca."}
      </p>
    `;
  }

  return `
    <ol class="move-list">
      ${moveLog.map((move) => renderMoveItem(move, isReviewing, activeStep)).join("")}
    </ol>
  `;
}

function renderMoveItem(move, isReviewing = false, activeStep = 0) {
  const detail = describeMove(move);
  const isActive = isReviewing && move.moveNumber === activeStep;
  const isPast = isReviewing && move.moveNumber < activeStep;
  const content = `
    ${renderMoveSymbol(move, detail)}
    <span class="move-main">${detail.title}</span>
    <span class="move-detail">${detail.detail}</span>
  `;

  if (!isReviewing) {
    return `<li class="move-item">${content}</li>`;
  }

  return `
    <li>
      <button
        class="move-item move-item--review ${isActive ? "move-item--active" : ""} ${isPast ? "move-item--past" : ""}"
        data-review-step="${move.moveNumber}"
        type="button"
      >
        ${content}
      </button>
    </li>
  `;
}

function renderMoveSymbol(move, detail) {
  const label = `Paso ${move.moveNumber}: ${detail.title}`;

  if (move.type === "piece") {
    return `
      <span class="move-symbol move-symbol--piece move-symbol--${move.pieceId}" aria-label="${label}">
        ${renderPieceSprite(move.pieceId, { compact: true })}
      </span>
    `;
  }

  return `
    <span class="move-symbol move-symbol--card move-symbol--${move.action}" aria-label="${label}">
      ${icon(move.action)}
    </span>
  `;
}

function describeMove(move) {
  if (move.type === "piece") {
    const piece = PIECE_BY_ID[move.pieceId];

    return {
      title: piece?.name ?? "Pieza",
      detail: `${cellLabel(move.from)} a ${cellLabel(move.to)}`
    };
  }

  return {
    title: "Carta",
    detail: transformActionLabel(move.action)
  };
}

function transformActionLabel(action) {
  const labels = {
    flipH: "Espejo horizontal",
    flipV: "Espejo vertical",
    rotateCCW: "Giro -90",
    rotateCW: "Giro +90"
  };

  return labels[action] ?? "Transformacion";
}

function cellLabel(cellIndex) {
  const { row, col } = coordFromIndex(cellIndex);
  return `${String.fromCharCode(65 + col)}${row + 1}`;
}

function renderStarTargets(starTargets, moves) {
  return `
    <div class="star-ladder" aria-label="Objetivos de estrellas">
      ${renderStarTarget(3, "Perfecta", starTargets.three, moves)}
      ${renderStarTarget(2, "Buena", starTargets.two, moves)}
      ${renderStarTarget(1, "Completa", starTargets.one, moves)}
    </div>
  `;
}

function renderStarTarget(stars, label, limit, moves) {
  const isPast = moves > limit;

  return `
    <span class="star-target star-target--${stars} ${isPast ? "star-target--missed" : ""}">
      <span class="star-icons" aria-hidden="true">${renderStars(stars)}</span>
      <strong>${label}</strong>
      <span>${formatMoves(limit)} o menos</span>
    </span>
  `;
}

function renderStars(count) {
  return Array.from({ length: count }, () => '<span class="star-icon">&#9733;</span>').join("");
}

function formatMoves(moves) {
  return `${moves} ${moves === 1 ? "mov" : "movs"}`;
}

function formatCards(cards) {
  return `${cards} ${cards === 1 ? "carta" : "cartas"}`;
}

function formatPerfectCards(cards) {
  return `${cards} ${cards === 1 ? "perfecta" : "perfectas"}`;
}

function formatResets(resets) {
  return `${resets} ${resets === 1 ? "reinicio" : "reinicios"}`;
}

function getStarTargets(state) {
  return state.starTargets ?? {
    three: state.optimalMoves,
    two: state.optimalMoves + 2,
    one: state.optimalMoves + 4
  };
}

function getHudState(state, selectedReviewCard) {
  if (selectedReviewCard) {
    return {
      moves: selectedReviewCard.moves,
      resets: selectedReviewCard.resets ?? 0,
      starTargets: selectedReviewCard.starTargets,
      cardNumber: selectedReviewCard.cardNumber,
      completedCards: selectedReviewCard.completedCards ?? selectedReviewCard.cardNumber
    };
  }

  return {
    moves: state.moves,
    resets: state.resets ?? 0,
    starTargets: getStarTargets(state),
    cardNumber: state.currentCardNumber,
    completedCards: state.completedCards
  };
}

function getSelectedReviewCard(state, selectedReviewCardNumber) {
  if (!selectedReviewCardNumber) {
    return null;
  }

  return (state.completedHistory ?? []).find(
    (card) => card.cardNumber === selectedReviewCardNumber
  ) ?? null;
}

function createSelectedReview(card, requestedStep = null) {
  const replay = card.replay ? replayCard(card.replay) : null;
  const replaySteps = replay?.steps ?? [];
  const stepCount = replaySteps.length || card.actions?.length || card.moveLog?.length || 0;
  const stepIndex = clampReviewStep(
    requestedStep ?? stepCount,
    stepCount
  );
  const initialTargetTransform = cloneTransform(
    card.replay?.initialTargetTransform ?? IDENTITY_TRANSFORM
  );
  const previousStep = stepIndex <= 1 ? null : replaySteps[stepIndex - 2];
  const currentStep = stepIndex > 0 ? replaySteps[stepIndex - 1] : null;
  const board = currentStep?.board ?? card.initialBoard ?? card.finalBoard;
  const targetTransform = currentStep?.targetTransform ?? initialTargetTransform;
  const previousBoard = previousStep?.board ?? card.initialBoard ?? card.finalBoard;
  const previousTargetTransform = previousStep?.targetTransform ?? initialTargetTransform;

  return {
    ...card,
    replayResult: replay,
    stepCount,
    stepIndex,
    board,
    previousBoard,
    targetTransform,
    previousTargetTransform,
    targetLayout: transformLayout(card.target, targetTransform),
    activeAction: currentStep?.action ?? null,
    activeMove: stepIndex > 0 ? (card.moveLog ?? [])[stepIndex - 1] ?? null : null,
    verified: replay?.verified ?? Boolean(card.finalBoard)
  };
}

function clampReviewStep(step, stepCount) {
  const numericStep = Number(step);

  if (!Number.isFinite(numericStep)) {
    return stepCount;
  }

  return Math.max(0, Math.min(stepCount, Math.trunc(numericStep)));
}

function getReviewBoardStatus(review) {
  if (!review) {
    return "Historial";
  }

  if (review.stepIndex <= 0) {
    return "Inicio";
  }

  if (review.stepIndex >= review.stepCount) {
    return "Final";
  }

  return `Paso ${review.stepIndex}`;
}

function renderBoard(state, tutorialFocus = null) {
  const selectedCell = state.selectedPieceId ? state.board[state.selectedPieceId] : null;
  const locked = isBoardLocked(state);
  const focusedCells = tutorialFocus?.cells ?? [];

  return `
    <div class="board-grid board-grid--play" role="grid">
      ${allCells()
        .map((cellIndex) => {
          const pieceId = pieceAt(state.board, cellIndex);
          const isLegal = state.legalDestinations.includes(cellIndex);
          const isSelected = selectedCell === cellIndex;
          const tone = cellTone(cellIndex);
          const pieceName = pieceId ? PIECE_BY_ID[pieceId].name : "Casilla vacia";
          const tutorialCellClass = getTutorialCellClass(tutorialFocus, cellIndex);
          const tutorialCellLocked = Boolean(tutorialFocus && !focusedCells.includes(cellIndex));
          const showLegalHint = isLegal && !tutorialFocus;

          return `
            <button
              class="board-cell board-cell--${tone} ${pieceId ? "has-piece" : ""} ${showLegalHint ? "is-legal" : ""} ${isSelected ? "is-selected" : ""} ${tutorialCellClass}"
              data-play-cell="${cellIndex}"
              aria-label="${pieceName}"
              role="gridcell"
              ${locked || tutorialCellLocked ? "disabled" : ""}
            >
              ${pieceId ? renderPieceSprite(pieceId) : ""}
              ${showLegalHint ? '<span class="move-dot"></span>' : ""}
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderReviewBoard(review) {
  const activeAction = review.activeAction;
  const isCardAction = isCardActionType(activeAction?.type);

  return `
    <div class="board-grid board-grid--play board-grid--review ${isCardAction ? "board-grid--replay-card-action" : ""}" role="img" aria-label="Replay visual del historial">
      ${allCells()
        .map((cellIndex) => {
          const pieceId = pieceAt(review.board, cellIndex);
          const tone = cellTone(cellIndex);
          const pieceName = pieceId ? PIECE_BY_ID[pieceId].name : "Casilla vacia";
          const isOrigin = activeAction?.type === ACTION_TYPES.MOVE_PIECE && activeAction.from === cellIndex;
          const isDestination = activeAction?.type === ACTION_TYPES.MOVE_PIECE && activeAction.to === cellIndex;
          const highlightClass = [
            isOrigin ? "is-replay-origin" : "",
            isDestination ? "is-replay-destination" : "",
            isCardAction ? "is-replay-card-context" : ""
          ].filter(Boolean).join(" ");

          return `
            <div class="board-cell board-cell--review-${tone} ${pieceId ? "has-piece" : ""} ${highlightClass}" aria-label="${pieceName}">
              ${pieceId ? renderPieceSprite(pieceId) : ""}
              ${isOrigin ? '<span class="replay-origin-dot"></span>' : ""}
              ${isDestination ? '<span class="replay-destination-ring"></span>' : ""}
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderMiniBoard(layout, variant, options = {}) {
  const reviewClass = options.review ? " board-grid--review-card" : "";
  const replayFocusClass = options.replayFocus ? " board-grid--replay-card-action" : "";

  return `
    <div class="board-grid board-grid--${variant}${reviewClass}${replayFocusClass}" aria-hidden="true">
      ${allCells()
        .map((cellIndex) => {
          const pieceId = pieceAt(layout, cellIndex);
          const tone = cellTone(cellIndex);
          const toneClass = options.review ? `board-cell--review-${tone}` : `board-cell--${tone}`;

          return `
            <div class="board-cell ${toneClass} ${pieceId ? "has-piece" : ""} ${options.replayFocus ? "is-replay-card-context" : ""}">
              ${pieceId ? renderPieceSprite(pieceId, { compact: true }) : ""}
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function cellTone(cellIndex) {
  const { row, col } = coordFromIndex(cellIndex);
  return (row + col) % 2 === 0 ? "light" : "dark";
}

function renderActionButton(action, label, title, disabled = false, className = "") {
  return `
    <button
      class="action-button ${className}"
      data-action="${action}"
      title="${title}"
      aria-label="${title}"
      ${disabled ? "disabled" : ""}
    >
      ${icon(action)}
      <span>${label}</span>
    </button>
  `;
}

function renderTutorialActionButton(state, tutorialFocus, action, label, title) {
  const allowedActions = tutorialFocus?.actions ?? [];
  const actionIsFocused = allowedActions.includes(action);
  const className = tutorialFocus
    ? actionIsFocused
      ? "is-tutorial-focus-surface"
      : "tutorial-muted"
    : "";
  const disabled = isBoardLocked(state) || Boolean(tutorialFocus && !actionIsFocused);

  return renderActionButton(action, label, title, disabled, className);
}

function getTutorialFocus(state, selectedReviewCard, transitionPhase) {
  if (
    state.modeId !== MODE_IDS.TUTORIAL ||
    selectedReviewCard ||
    state.solved ||
    state.failed ||
    isRunFinished(state) ||
    transitionPhase !== "idle"
  ) {
    return null;
  }

  const lesson = getTutorialLesson(state.currentCardNumber);

  if (lesson.focusAfterAction && hasAction(state, lesson.focusAfterAction.action)) {
    return normalizeTutorialFocus(lesson.focusAfterAction);
  }

  return normalizeTutorialFocus(lesson.focus);
}

function normalizeTutorialFocus(focus = {}) {
  const actions = [...(focus.actions ?? [])];
  const cells = [...(focus.cells ?? [])];

  return {
    actions,
    cells,
    boardReference: Boolean(focus.boardReference || (actions.length > 0 && cells.length === 0)),
    target: Boolean(focus.target)
  };
}

function hasAction(state, actionType) {
  return (state.actions ?? []).some((action) => action.type === actionType);
}

function getTutorialTargetPanelClass(tutorialFocus) {
  if (!tutorialFocus) {
    return "";
  }

  return tutorialFocus.target || tutorialFocus.actions.length > 0
    ? ""
    : "tutorial-muted";
}

function getTutorialBoardPanelClass(tutorialFocus) {
  if (!tutorialFocus) {
    return "";
  }

  if (tutorialFocus.cells.length > 0) {
    return "";
  }

  return tutorialFocus.boardReference ? "tutorial-reference" : "tutorial-muted";
}

function getTutorialCellClass(tutorialFocus, cellIndex) {
  if (!tutorialFocus) {
    return "";
  }

  if (tutorialFocus.boardReference) {
    return "is-tutorial-reference";
  }

  const focusIndex = tutorialFocus.cells.indexOf(cellIndex);

  if (focusIndex < 0) {
    return "is-tutorial-muted";
  }

  const roleClass = focusIndex === 0
    ? "is-tutorial-origin"
    : focusIndex === tutorialFocus.cells.length - 1
      ? "is-tutorial-destination"
      : "is-tutorial-path";

  return `is-tutorial-focus ${roleClass}`;
}

function isRunFinished(state) {
  return state.run?.status === "finished";
}

function hasInfiniteRunProgress(state) {
  return Boolean(
    (state.run?.completedCards ?? state.completedCards ?? 0) > 0 ||
    (state.moves ?? 0) > 0 ||
    (state.resets ?? 0) > 0
  );
}

function isBoardLocked(state) {
  return state.solved || state.failed || isRunFinished(state);
}

function formatClock(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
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

function formatEfficiency(efficiency = 1) {
  return `${Math.round(Math.max(0, Number(efficiency ?? 0)) * 100)}%`;
}
