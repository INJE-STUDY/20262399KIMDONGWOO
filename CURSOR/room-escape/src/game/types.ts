export interface GameFlags {
  memo_read: boolean;
  painting_removed: boolean;
  drawer_open: boolean;
  safe_open: boolean;
  door_open: boolean;
  red_book_taken: boolean;
}

export interface ItemDef {
  id: string;
  name: string;
  icon: string;
}

export interface HintDef {
  id: number;
  text: string;
  condition: (ctx: HintContext) => boolean;
}

export interface HintContext {
  flags: GameFlags;
  inventory: string[];
  elapsedSec: number;
  clickCount: number;
}

export const SAFE_CODE = "7391";
export const MAX_INVENTORY = 6;
export const MAX_HINTS = 3;

export const ITEMS: Record<string, ItemDef> = {
  small_key: { id: "small_key", name: "작은 열쇠", icon: "🔑" },
  master_key: { id: "master_key", name: "큰 열쇠", icon: "🗝️" },
};

export type GameScreen = "title" | "intro" | "playing" | "clear";
export type Overlay = "safe" | "menu" | null;

export interface GameState {
  screen: GameScreen;
  overlay: Overlay;
  flags: GameFlags;
  inventory: string[];
  selectedItem: string | null;
  message: string;
  hintsUsed: number;
  shownHintIds: number[];
  paintingClicks: number;
  clickCount: number;
  startTime: number | null;
  clearTime: number | null;
  safeInput: string;
}

export const HINTS: HintDef[] = [
  {
    id: 1,
    text: "책장을 자세히 살펴보세요.",
    condition: (ctx) => ctx.elapsedSec >= 120 || ctx.clickCount >= 15,
  },
  {
    id: 2,
    text: "책상 서랍에 쓸 곳이 있을 것 같아요.",
    condition: (ctx) => ctx.inventory.includes("small_key") && !ctx.flags.drawer_open,
  },
  {
    id: 3,
    text: "그림이 수상합니다. 자세히 보면...",
    condition: (ctx) => !ctx.flags.painting_removed && ctx.flags.drawer_open,
  },
];
