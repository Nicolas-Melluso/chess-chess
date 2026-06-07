import { cloneLayout } from "../board.js";
import { createRun, recordRunCardCompletion } from "../run.js";
import {
  invertTransformLayout
} from "../transforms.js";

export const TUTORIAL_MODE_ID = "tutorial";

const ROTATE_CW = { rotation: 1, flipH: false, flipV: false };
const FLIP_H = { rotation: 0, flipH: true, flipV: false };
const FLIP_V = { rotation: 0, flipH: false, flipV: true };

const TUTORIAL_START_BOARD = {
  rook: 0,
  bishop: 3,
  knight: 5,
  queen: 8,
  king: 6
};

export const TUTORIAL_LESSONS = [
  {
    id: "tutorial-01",
    title: "Primer movimiento",
    eyebrow: "Torre",
    body: "Selecciona la torre y llevala una casilla hacia la derecha.",
    goal: "Torre A1 a B1",
    moveLimit: 3,
    focus: {
      cells: [0, 1]
    },
    createDeal(board = TUTORIAL_START_BOARD) {
      return createTutorialDeal({
        board,
        target: {
          ...board,
          rook: 1
        },
        optimalMoves: 1,
        moveLimit: 3
      });
    }
  },
  {
    id: "tutorial-02",
    title: "Girar la carta",
    eyebrow: "Carta",
    body: "Ahora el tablero ya esta bien: gira la carta +90 para que coincida.",
    goal: "Usar +90",
    moveLimit: 2,
    focus: {
      actions: ["rotateCW"],
      target: true
    },
    createDeal(board) {
      return createTutorialDeal({
        board,
        target: invertTransformLayout(board, ROTATE_CW),
        optimalMoves: 1,
        moveLimit: 2
      });
    }
  },
  {
    id: "tutorial-03",
    title: "Espejo horizontal",
    eyebrow: "Carta",
    body: "La carta puede voltearse. Usa H para reflejarla y completar la figura.",
    goal: "Usar H",
    moveLimit: 2,
    focus: {
      actions: ["flipH"],
      target: true
    },
    createDeal(board) {
      return createTutorialDeal({
        board,
        target: invertTransformLayout(board, FLIP_H),
        optimalMoves: 1,
        moveLimit: 2
      });
    }
  },
  {
    id: "tutorial-04",
    title: "Carta y pieza",
    eyebrow: "Combo",
    body: "Voltea la carta en vertical y mueve la reina hacia el centro de la fila.",
    goal: "V + Reina C3 a B3",
    moveLimit: 4,
    focus: {
      actions: ["flipV"],
      target: true
    },
    focusAfterAction: {
      action: "flipV",
      cells: [8, 7]
    },
    createDeal(board) {
      const targetPose = {
        ...board,
        queen: 7
      };

      return createTutorialDeal({
        board,
        target: invertTransformLayout(targetPose, FLIP_V),
        optimalMoves: 2,
        moveLimit: 4
      });
    }
  },
  {
    id: "tutorial-05",
    title: "Salto del caballo",
    eyebrow: "Caballo",
    body: "El caballo salta en L. Llevalo hasta la esquina libre para cerrar el tutorial.",
    goal: "Caballo C2 a A1",
    moveLimit: 3,
    focus: {
      cells: [5, 0]
    },
    createDeal(board) {
      return createTutorialDeal({
        board,
        target: {
          ...board,
          knight: 0
        },
        optimalMoves: 1,
        moveLimit: 3
      });
    }
  }
];

export function getTutorialLesson(cardNumber = 1) {
  return TUTORIAL_LESSONS[cardNumber - 1] ?? TUTORIAL_LESSONS[0];
}

export const tutorialMode = {
  id: TUTORIAL_MODE_ID,
  label: "Tutorial",

  resolveOptions() {
    return {};
  },

  resolveSeed() {
    return "CC-TUTORIAL";
  },

  createInitialDeal() {
    return getTutorialLesson(1).createDeal(cloneLayout(TUTORIAL_START_BOARD));
  },

  createNextDeal(board, _rng = Math.random, context = {}) {
    const nextCardNumber = (context.run?.completedCards ?? 0) + 2;
    return getTutorialLesson(nextCardNumber).createDeal(cloneLayout(board));
  },

  createRun({ board, seed, startedAt } = {}) {
    return {
      ...createRun({
        modeId: TUTORIAL_MODE_ID,
        initialBoard: board,
        seed,
        startedAt
      }),
      totalCards: TUTORIAL_LESSONS.length,
      modeOptions: {}
    };
  },

  recordCardCompletion(run, completedCard) {
    return recordRunCardCompletion(run, completedCard);
  },

  shouldFinishAfterCompletion(_state, _completedCard, run) {
    return (run.completedCards ?? 0) >= TUTORIAL_LESSONS.length;
  }
};

function createTutorialDeal({ board, target, optimalMoves, moveLimit }) {
  return {
    board: cloneLayout(board),
    target: cloneLayout(target),
    optimalMoves,
    moveLimit,
    starTargets: createTutorialStarTargets(optimalMoves, moveLimit)
  };
}

function createTutorialStarTargets(optimalMoves, moveLimit) {
  return {
    three: optimalMoves,
    two: Math.min(optimalMoves + 1, moveLimit),
    one: moveLimit
  };
}
