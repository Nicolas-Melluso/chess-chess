import { isAchievementUnlocked } from "./achievements.js";

export const COLLECTION_CATEGORIES = [
  { id: "badge", title: "Insignias", icon: "badge" },
  { id: "board", title: "Tableros", icon: "collection" },
  { id: "pieces", title: "Piezas", icon: "collection" }
];

export const COLLECTION_ITEMS = [
  {
    id: "badge_first_loop",
    category: "badge",
    title: "Loop inicial",
    description: "Primera run infinita cerrada.",
    rarity: "Comun",
    icon: "infinite",
    achievementId: "first_infinite_run"
  },
  {
    id: "badge_daily_fire",
    category: "badge",
    title: "Fuego diario",
    description: "Racha diaria de 3 dias.",
    rarity: "Raro",
    icon: "calendar",
    achievementId: "daily_streak_three"
  },
  {
    id: "badge_tower_crown",
    category: "badge",
    title: "Corona de torre",
    description: "Todas las estrellas de Torre.",
    rarity: "Epico",
    icon: "trophy",
    achievementId: "tower_crown"
  },
  {
    id: "board_classic",
    category: "board",
    title: "Clasico",
    description: "Marron y blanco base.",
    rarity: "Inicial",
    swatch: "classic",
    unlockedByDefault: true
  },
  {
    id: "board_daily_sun",
    category: "board",
    title: "Amanecer daily",
    description: "Desbloqueado al completar un Daily.",
    rarity: "Comun",
    swatch: "daily",
    achievementId: "first_daily"
  },
  {
    id: "board_tower_stone",
    category: "board",
    title: "Piedra de torre",
    description: "Desbloqueado con 9 estrellas de Torre.",
    rarity: "Raro",
    swatch: "tower",
    achievementId: "tower_nine_stars"
  },
  {
    id: "pieces_classic",
    category: "pieces",
    title: "Piezas clasicas",
    description: "Set inicial blanco y negro.",
    rarity: "Inicial",
    pieceId: "king",
    unlockedByDefault: true
  },
  {
    id: "pieces_speed",
    category: "pieces",
    title: "Set relampago",
    description: "Desbloqueado resolviendo 5 cartas contra reloj.",
    rarity: "Raro",
    pieceId: "knight",
    achievementId: "time_attack_five_cards"
  },
  {
    id: "pieces_precision",
    category: "pieces",
    title: "Set precision",
    description: "Desbloqueado con una racha de 3 perfectas.",
    rarity: "Epico",
    pieceId: "queen",
    achievementId: "perfect_streak_three"
  }
];

export function getCollectionStates(progress = null) {
  return COLLECTION_ITEMS.map((item) => {
    const unlocked = Boolean(
      item.unlockedByDefault ||
      (item.achievementId && isAchievementUnlocked(progress, item.achievementId))
    );

    return {
      ...item,
      unlocked
    };
  });
}

export function getCollectionStats(progress = null) {
  const states = getCollectionStates(progress);
  const unlocked = states.filter((item) => item.unlocked).length;

  return {
    total: states.length,
    unlocked,
    locked: states.length - unlocked,
    percent: states.length > 0 ? Math.round((unlocked / states.length) * 100) : 0
  };
}
