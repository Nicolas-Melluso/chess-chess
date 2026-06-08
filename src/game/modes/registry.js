import { DAILY_MODE_ID, dailyMode } from "./daily.js";
import { EXPLORATION_MODE_ID, explorationMode } from "./exploration.js";
import { INFINITE_MODE_ID, infiniteMode } from "./infinite.js";
import { TIME_ATTACK_MODE_ID, timeAttackMode } from "./timeAttack.js";
import { TUTORIAL_MODE_ID, tutorialMode } from "./tutorial.js";
import { TOWER_MODE_ID, towerMode } from "./tower.js";

export const MODE_REGISTRY_VERSION = "exploration-v1";

export const MODE_IDS = {
  TUTORIAL: TUTORIAL_MODE_ID,
  INFINITE: INFINITE_MODE_ID,
  TIME_ATTACK: TIME_ATTACK_MODE_ID,
  DAILY: DAILY_MODE_ID,
  TOWER: TOWER_MODE_ID,
  EXPLORATION: EXPLORATION_MODE_ID
};

const GAME_MODES = {
  [TUTORIAL_MODE_ID]: tutorialMode,
  [INFINITE_MODE_ID]: infiniteMode,
  [TIME_ATTACK_MODE_ID]: timeAttackMode,
  [DAILY_MODE_ID]: dailyMode,
  [TOWER_MODE_ID]: towerMode,
  [EXPLORATION_MODE_ID]: explorationMode
};

export function getGameMode(modeId = INFINITE_MODE_ID) {
  return GAME_MODES[modeId] ?? infiniteMode;
}

export function listGameModes() {
  return Object.values(GAME_MODES);
}
