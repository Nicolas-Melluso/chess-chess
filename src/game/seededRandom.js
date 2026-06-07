const UINT32_MAX_PLUS_ONE = 0x100000000;
const DEFAULT_SEED_PREFIX = "CC";
const SEED_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const SEED_LENGTH = 6;

export function createGameSeed(rng = Math.random) {
  const nextRandom = typeof rng === "function" ? rng : Math.random;
  const seedBody = Array.from({ length: SEED_LENGTH }, () =>
    SEED_ALPHABET[clampRandomIndex(nextRandom(), SEED_ALPHABET.length)]
  ).join("");

  return `${DEFAULT_SEED_PREFIX}-${seedBody}`;
}

export function createRngState(seed) {
  const state = hashSeed(String(seed ?? ""));
  return state === 0 ? 0x6d2b79f5 : state;
}

export function createRngSession(initialState) {
  let state = normalizeState(initialState);

  return {
    next() {
      state = nextRngState(state);
      return state / UINT32_MAX_PLUS_ONE;
    },

    getState() {
      return state;
    }
  };
}

export function runWithRng(initialState, producer) {
  const rng = createRngSession(initialState);
  const value = producer(() => rng.next());

  return {
    value,
    rngState: rng.getState()
  };
}

function nextRngState(state) {
  return (Math.imul(1664525, normalizeState(state)) + 1013904223) >>> 0;
}

function normalizeState(state) {
  return Number(state ?? 0) >>> 0;
}

function clampRandomIndex(value, length) {
  return Math.min(length - 1, Math.max(0, Math.floor(value * length)));
}

function hashSeed(seed) {
  let hash = 2166136261;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}
