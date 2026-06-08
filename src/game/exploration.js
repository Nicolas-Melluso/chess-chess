import { createRngState, createRngSession } from "./seededRandom.js";

export const EXPLORATION_MAP_SIZE = 17;
export const EXPLORATION_VIEW_RADIUS = 3;
export const EXPLORATION_START_LIVES = 5;
export const EXPLORATION_CHEST_COUNT = 18;

const DIRECTIONS = {
  up: { dx: 0, dy: -1 },
  right: { dx: 1, dy: 0 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 }
};

const TERRAIN_TYPES = ["ground", "grass", "stone", "ruin"];

const LOOT_TABLE = {
  common: ["Polvo de torre", "Moneda antigua", "Madera clara"],
  rare: ["Fragmento azul", "Sello del tablero", "Llave gastada"],
  epic: ["Insignia violeta", "Nucleo de reina", "Cristal de salto"],
  legendary: ["Corona perdida", "Tablero solar", "Relicario del rey"]
};

export function createExplorationState(seed = "CC-EXPLORE") {
  const size = EXPLORATION_MAP_SIZE;
  const start = {
    x: Math.floor(size / 2),
    y: Math.floor(size / 2)
  };
  const rng = createRngSession(createRngState(seed));
  const tiles = createTerrainTiles(size, rng);
  const chests = createChests(size, start, rng);
  const state = {
    seed,
    size,
    player: start,
    lives: EXPLORATION_START_LIVES,
    openedChests: 0,
    totalChests: chests.length,
    discovered: {},
    tiles,
    chests,
    loot: [],
    activeChestId: null,
    lastResult: null,
    gameOver: false,
    status: "Explora el mapa"
  };

  return revealAround(state, start);
}

export function moveExplorer(state, direction) {
  const vector = DIRECTIONS[direction];

  if (!vector) {
    return state;
  }

  return moveExplorerTo(state, {
    x: state.player.x + vector.dx,
    y: state.player.y + vector.dy
  });
}

export function moveExplorerTo(state, position) {
  if (!state || state.gameOver || state.activeChestId) {
    return state;
  }

  const target = normalizePosition(position);

  if (!isInsideMap(state, target) || !isAdjacent(state.player, target)) {
    return state;
  }

  const nextState = {
    ...state,
    player: target,
    status: getChestAt(state, target)?.opened === false
      ? "Cofre encontrado"
      : "Explora el mapa"
  };

  return revealAround(nextState, target);
}

export function startExplorationChestAttempt(state, chestId = null) {
  const chest = chestId
    ? getChestById(state, chestId)
    : getChestAt(state, state.player);

  if (!chest || chest.opened || state.gameOver) {
    return state;
  }

  return {
    ...state,
    activeChestId: chest.id,
    chests: state.chests.map((item) =>
      item.id === chest.id
        ? { ...item, attempts: (item.attempts ?? 0) + 1 }
        : item
    ),
    status: "Resolviendo cofre"
  };
}

export function completeExplorationChest(state, completedCard) {
  const chestId = completedCard?.modeOptions?.chestId ?? state.activeChestId;
  const chest = getChestById(state, chestId);
  const stars = Math.max(0, Math.min(3, Number(completedCard?.stars ?? 0)));

  if (!chest || chest.opened) {
    return {
      ...state,
      activeChestId: null
    };
  }

  if (stars <= 0) {
    const lives = Math.max(0, (state.lives ?? EXPLORATION_START_LIVES) - 1);

    return {
      ...state,
      lives,
      activeChestId: null,
      lastResult: {
        type: "failed",
        chestId: chest.id,
        stars,
        moves: completedCard?.moves ?? 0,
        lostLife: true
      },
      gameOver: lives <= 0,
      status: lives <= 0 ? "Expedicion perdida" : "Sin recompensa"
    };
  }

  const loot = createLootForChest(state.seed, chest, stars);
  const chests = state.chests.map((item) =>
    item.id === chest.id
      ? { ...item, opened: true, stars, loot, openedAt: Date.now() }
      : item
  );

  return {
    ...state,
    chests,
    openedChests: (state.openedChests ?? 0) + 1,
    loot: [loot, ...(state.loot ?? [])].slice(0, 24),
    activeChestId: null,
    lastResult: {
      type: "opened",
      chestId: chest.id,
      stars,
      moves: completedCard?.moves ?? 0,
      loot
    },
    status: `${loot.rarityLabel}: ${loot.title}`
  };
}

export function getExplorationStats(state) {
  return {
    lives: state?.lives ?? EXPLORATION_START_LIVES,
    openedChests: state?.openedChests ?? 0,
    totalChests: state?.totalChests ?? 0,
    lootCount: state?.loot?.length ?? 0,
    discoveredCount: Object.keys(state?.discovered ?? {}).length
  };
}

export function getExplorationViewport(state, radius = EXPLORATION_VIEW_RADIUS) {
  const player = state.player;
  const tiles = [];

  for (let y = player.y - radius; y <= player.y + radius; y += 1) {
    for (let x = player.x - radius; x <= player.x + radius; x += 1) {
      const position = { x, y };
      const key = positionKey(position);
      const inside = isInsideMap(state, position);
      const discovered = inside && Boolean(state.discovered[key]);
      const chest = inside ? getChestAt(state, position) : null;

      tiles.push({
        key,
        x,
        y,
        inside,
        discovered,
        terrain: inside ? state.tiles[key] ?? "ground" : "void",
        chest,
        isPlayer: inside && player.x === x && player.y === y,
        isAdjacent: inside && isAdjacent(player, position)
      });
    }
  }

  return tiles;
}

export function getChestAt(state, position = state?.player) {
  const normalized = normalizePosition(position);
  return (state?.chests ?? []).find((chest) => chest.x === normalized.x && chest.y === normalized.y) ?? null;
}

export function getChestById(state, chestId) {
  return (state?.chests ?? []).find((chest) => chest.id === chestId) ?? null;
}

export function getExplorationDirections() {
  return Object.keys(DIRECTIONS);
}

export function positionKey(position) {
  const normalized = normalizePosition(position);
  return `${normalized.x},${normalized.y}`;
}

function revealAround(state, center, radius = EXPLORATION_VIEW_RADIUS) {
  const discovered = { ...(state.discovered ?? {}) };

  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      const position = { x, y };

      if (isInsideMap(state, position)) {
        discovered[positionKey(position)] = true;
      }
    }
  }

  return {
    ...state,
    discovered
  };
}

function createTerrainTiles(size, rng) {
  const tiles = {};

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const noise = rng.next();
      const terrain = noise > 0.82
        ? "ruin"
        : noise > 0.62
          ? "stone"
          : noise > 0.28
            ? "grass"
            : "ground";

      tiles[positionKey({ x, y })] = terrain;
    }
  }

  return tiles;
}

function createChests(size, start, rng) {
  const chests = [];
  const used = new Set([positionKey(start)]);
  let attempts = 0;

  while (chests.length < EXPLORATION_CHEST_COUNT && attempts < 300) {
    attempts += 1;
    const x = 1 + Math.floor(rng.next() * (size - 2));
    const y = 1 + Math.floor(rng.next() * (size - 2));
    const position = { x, y };
    const distance = manhattan(start, position);
    const key = positionKey(position);

    if (used.has(key) || distance < 3) {
      continue;
    }

    used.add(key);
    chests.push({
      id: `exp-chest-${String(chests.length + 1).padStart(2, "0")}`,
      x,
      y,
      opened: false,
      attempts: 0,
      biome: TERRAIN_TYPES[Math.floor(rng.next() * TERRAIN_TYPES.length)] ?? "ground"
    });
  }

  return chests;
}

function createLootForChest(seed, chest, stars) {
  const rng = createRngSession(createRngState(`${seed}:${chest.id}:${stars}:${chest.attempts ?? 0}`));
  const rarity = pickRarity(stars, rng.next());
  const table = LOOT_TABLE[rarity] ?? LOOT_TABLE.common;
  const title = table[Math.floor(rng.next() * table.length)] ?? table[0];

  return {
    id: `${chest.id}-${rarity}`,
    title,
    rarity,
    rarityLabel: formatRarity(rarity),
    stars,
    chestId: chest.id
  };
}

function pickRarity(stars, roll) {
  if (stars >= 3) {
    if (roll > 0.97) return "legendary";
    if (roll > 0.85) return "epic";
    if (roll > 0.5) return "rare";
    return "common";
  }

  if (stars === 2) {
    if (roll > 0.95) return "epic";
    if (roll > 0.7) return "rare";
    return "common";
  }

  return roll > 0.9 ? "rare" : "common";
}

function formatRarity(rarity) {
  return {
    common: "Comun",
    rare: "Raro",
    epic: "Epico",
    legendary: "Legendario"
  }[rarity] ?? "Comun";
}

function isInsideMap(state, position) {
  return (
    position.x >= 0 &&
    position.y >= 0 &&
    position.x < state.size &&
    position.y < state.size
  );
}

function isAdjacent(a, b) {
  return manhattan(a, b) === 1;
}

function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function normalizePosition(position = {}) {
  return {
    x: Number(position.x ?? 0),
    y: Number(position.y ?? 0)
  };
}
