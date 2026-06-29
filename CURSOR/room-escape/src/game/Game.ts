import { ITEMS, MAX_INVENTORY, SAFE_CODE, type GameState } from "./types";

export type { GameState } from "./types";

export function createInitialState(): GameState {
  return {
    screen: "title",
    overlay: null,
    flags: {
      memo_read: false,
      painting_removed: false,
      drawer_open: false,
      safe_open: false,
      door_open: false,
      red_book_taken: false,
    },
    inventory: [],
    selectedItem: null,
    message: "",
    hintsUsed: 0,
    shownHintIds: [],
    paintingClicks: 0,
    clickCount: 0,
    startTime: null,
    clearTime: null,
    safeInput: "",
  };
}

function addItem(state: GameState, itemId: string): GameState {
  if (state.inventory.includes(itemId)) return state;
  if (state.inventory.length >= MAX_INVENTORY) {
    return { ...state, message: "가방이 가득 찼다." };
  }
  return {
    ...state,
    inventory: [...state.inventory, itemId],
    selectedItem: null,
    message: `${ITEMS[itemId]?.name ?? itemId}을(를) 얻었다.`,
  };
}

function removeItem(state: GameState, itemId: string): GameState {
  return {
    ...state,
    inventory: state.inventory.filter((id) => id !== itemId),
    selectedItem: state.selectedItem === itemId ? null : state.selectedItem,
  };
}

function winGame(state: GameState): GameState {
  const clearTime = state.startTime ? Math.floor((Date.now() - state.startTime) / 1000) : 0;
  const prev = getBestTime();
  if (prev === null || clearTime < prev) {
    localStorage.setItem("room-escape-best-time", String(clearTime));
  }
  localStorage.setItem("room-escape-cleared", "true");
  return {
    ...removeItem(state, "master_key"),
    flags: { ...state.flags, door_open: true },
    screen: "clear",
    clearTime,
    message: "문이 열린다! 탈출 성공!",
  };
}

/** 인벤토리에 맞는 아이템이 있으면 자동 사용 (선택 없이도 진행 가능) */
function autoUseItem(state: GameState, hotspotId: string): GameState | null {
  const { inventory, flags } = state;

  if (
    hotspotId === "desk_drawer" &&
    !flags.drawer_open &&
    inventory.includes("small_key")
  ) {
    return {
      ...removeItem(state, "small_key"),
      flags: { ...flags, drawer_open: true },
      message: "작은 열쇠로 서랍을 열었다. 안은 비어 있지만 다른 단서를 찾아보자.",
    };
  }

  if (
    hotspotId === "door" &&
    !flags.door_open &&
    inventory.includes("master_key")
  ) {
    return winGame(state);
  }

  return null;
}

function handleItemUse(state: GameState, hotspotId: string): GameState {
  const item = state.selectedItem!;

  if (hotspotId === "desk_drawer" && item === "small_key" && !state.flags.drawer_open) {
    return {
      ...removeItem(state, "small_key"),
      flags: { ...state.flags, drawer_open: true },
      message: "작은 열쇠로 서랍을 열었다. 안은 비어 있지만 다른 단서를 찾아보자.",
    };
  }

  if (hotspotId === "door" && item === "master_key" && !state.flags.door_open) {
    return winGame(state);
  }

  return { ...state, message: "여기엔 안 맞는 것 같다." };
}

export function handleHotspotClick(state: GameState, hotspotId: string): GameState {
  if (state.screen !== "playing" || state.overlay) return state;

  let next: GameState = { ...state, clickCount: state.clickCount + 1 };

  if (next.selectedItem) {
    return handleItemUse(next, hotspotId);
  }

  const auto = autoUseItem(next, hotspotId);
  if (auto) return auto;

  switch (hotspotId) {
    case "door":
      return {
        ...next,
        message: inventoryHint(next, "master_key", "단단히 잠겨 있다. 큰 열쇠가 필요해 보인다."),
      };
    case "door_open":
      return { ...next, message: "문이 활짝 열려 있다. 밖으로 나갈 수 있다!" };
    case "painting": {
      const clicks = next.paintingClicks + 1;
      if (clicks >= 2) {
        return {
          ...next,
          paintingClicks: clicks,
          flags: { ...next.flags, painting_removed: true },
          message: "그림을 벽에서 떼었다. 뒤에 숫자가 적혀 있다: 7391",
        };
      }
      return {
        ...next,
        paintingClicks: clicks,
        message: "풍경화다. 가장자리가 들려 있다. 한 번 더 당겨볼까?",
      };
    }
    case "painting_back":
      return { ...next, message: "벽에 4자리 숫자가 적혀 있다: 7391" };
    case "bookshelf":
      if (!next.flags.red_book_taken) {
        return addItem(
          {
            ...next,
            flags: { ...next.flags, red_book_taken: true },
          },
          "small_key",
        );
      }
      return { ...next, message: "책장에는 더 이상 특별한 책이 없다." };
    case "red_book":
      if (!next.flags.red_book_taken) {
        return addItem(
          {
            ...next,
            flags: { ...next.flags, red_book_taken: true },
          },
          "small_key",
        );
      }
      return { ...next, message: "빨간 책은 이미 비어 있다." };
    case "desk":
      return {
        ...next,
        message: inventoryHint(
          next,
          "small_key",
          "책상 위에 메모가 있고, 아래 서랍이 잠겨 있다.",
        ),
      };
    case "memo":
      return {
        ...next,
        flags: { ...next.flags, memo_read: true },
        message:
          '메모: "금고 비밀번호는 그림 뒤에 숨겨져 있다. 책장의 빨간 책부터 시작하라."',
      };
    case "lamp":
      return { ...next, message: "램프 전구가 나갔다. 지금은 쓸모없어 보인다." };
    case "desk_drawer":
      return next.flags.drawer_open
        ? { ...next, message: "서랍 안은 비어 있다." }
        : {
            ...next,
            message: inventoryHint(
              next,
              "small_key",
              "서랍이 잠겨 있다. 작은 열쇠가 필요하다.",
            ),
          };
    case "safe":
      return { ...next, overlay: "safe", safeInput: "", message: "금고 다이얼을 돌려보자." };
    case "safe_open":
      return { ...next, message: "금고는 이미 열려 있다." };
    default:
      return next;
  }
}

function inventoryHint(state: GameState, itemId: string, fallback: string): string {
  if (state.inventory.includes(itemId)) {
    return `${ITEMS[itemId].name}을(를) 가지고 있다. 이곳을 클릭하면 사용할 수 있다.`;
  }
  return fallback;
}

export function handleSafeDigit(state: GameState, digit: string): GameState {
  if (state.overlay !== "safe") return state;
  if (state.safeInput.length >= 4) return state;
  return { ...state, safeInput: state.safeInput + digit };
}

export function handleSafeClear(state: GameState): GameState {
  if (state.overlay !== "safe") return state;
  return { ...state, safeInput: "" };
}

export function handleSafeSubmit(state: GameState): GameState {
  if (state.overlay !== "safe") return state;
  if (state.safeInput === SAFE_CODE) {
    return addItem(
      {
        ...state,
        overlay: null,
        safeInput: "",
        flags: { ...state.flags, safe_open: true },
      },
      "master_key",
    );
  }
  return { ...state, safeInput: "", message: "딸깍... 비밀번호가 틀렸다." };
}

export function handleSafeCancel(state: GameState): GameState {
  return { ...state, overlay: null, safeInput: "" };
}

export function toggleInventoryItem(state: GameState, itemId: string): GameState {
  const selecting = state.selectedItem !== itemId;
  return {
    ...state,
    selectedItem: selecting ? itemId : null,
    message: selecting
      ? `${ITEMS[itemId]?.name ?? itemId}(을)를 선택했다. 사용할 곳을 클릭하세요.`
      : "아이템 선택을 해제했다.",
  };
}

export function getElapsedSec(state: GameState): number {
  if (!state.startTime) return 0;
  return Math.floor((Date.now() - state.startTime) / 1000);
}

export function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}분 ${s.toString().padStart(2, "0")}초`;
}

export function hasClearedBefore(): boolean {
  return localStorage.getItem("room-escape-cleared") === "true";
}

export function getBestTime(): number | null {
  const raw = localStorage.getItem("room-escape-best-time");
  return raw ? Number(raw) : null;
}

export function resetPlayState(): GameState {
  const fresh = createInitialState();
  return {
    ...fresh,
    screen: "intro",
    startTime: Date.now(),
  };
}

export function getProgressSteps(state: GameState): { label: string; done: boolean }[] {
  return [
    { label: "작은 열쇠 획득", done: state.flags.red_book_taken },
    { label: "서랍 열기", done: state.flags.drawer_open },
    { label: "그림 뒤 숫자 확인", done: state.flags.painting_removed },
    { label: "금고 열기", done: state.flags.safe_open },
    { label: "문 열기", done: state.flags.door_open },
  ];
}
