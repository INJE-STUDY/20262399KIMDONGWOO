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
    message: `${ITEMS[itemId]?.name ?? itemId}을(를) 얻었다.`,
  };
}

function removeSelected(state: GameState): GameState {
  if (!state.selectedItem) return state;
  return {
    ...state,
    inventory: state.inventory.filter((id) => id !== state.selectedItem),
    selectedItem: null,
  };
}

export function handleHotspotClick(state: GameState, hotspotId: string): GameState {
  if (state.screen !== "playing" || state.overlay) return state;

  let next: GameState = { ...state, clickCount: state.clickCount + 1 };

  if (next.selectedItem) {
    return handleItemUse(next, hotspotId);
  }

  switch (hotspotId) {
    case "door":
      return { ...next, message: "단단히 잠겨 있다. 열쇠가 필요해 보인다." };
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
        message: "풍경화다. 오른쪽 아래가 살짝 들려 있다.",
      };
    }
    case "painting_back":
      return { ...next, message: "벽에 4자리 숫자가 적혀 있다: 7391" };
    case "bookshelf":
      return { ...next, message: "책이 빽빽하다. 빨간 책 한 권이 눈에 띈다." };
    case "red_book":
      return addItem(
        {
          ...next,
          flags: { ...next.flags, red_book_taken: true },
        },
        "small_key",
      );
    case "desk":
      return { ...next, message: "서랍이 잠겨 있다. 책상 위에 낡은 메모가 있다." };
    case "memo":
      return {
        ...next,
        flags: { ...next.flags, memo_read: true },
        message:
          '메모: "금고는 그림이 가리키는 방향을 기억하라. 책장의 빨간 책이 시작이다."',
      };
    case "lamp":
      return {
        ...next,
        message: "전구가 나갔다. 책상 서랍 안에 뭔가 있을지도 모른다.",
      };
    case "desk_drawer":
      return next.flags.drawer_open
        ? { ...next, message: "서랍 안은 비어 있다. 다른 단서를 찾아보자." }
        : { ...next, message: "작은 열쇠가 필요하다." };
    case "safe":
      return { ...next, overlay: "safe", safeInput: "", message: "금고 다이얼을 돌려보자." };
    case "safe_open":
      return { ...next, message: "금고는 이미 열려 있다." };
    default:
      return next;
  }
}

function handleItemUse(state: GameState, hotspotId: string): GameState {
  const item = state.selectedItem!;

  if (hotspotId === "desk_drawer" && item === "small_key" && !state.flags.drawer_open) {
    return {
      ...removeSelected(state),
      flags: { ...state.flags, drawer_open: true },
      message: "서랍이 열렸다! 안은 비어 있지만, 다른 단서를 찾을 때가 된 것 같다.",
    };
  }

  if (hotspotId === "door" && item === "master_key" && !state.flags.door_open) {
    const clearTime = state.startTime ? Math.floor((Date.now() - state.startTime) / 1000) : 0;
    const prev = getBestTime();
    if (prev === null || clearTime < prev) {
      localStorage.setItem("room-escape-best-time", String(clearTime));
    }
    localStorage.setItem("room-escape-cleared", "true");
    return {
      ...removeSelected(state),
      flags: { ...state.flags, door_open: true },
      screen: "clear",
      clearTime,
      message: "문이 열린다!",
    };
  }

  return { ...state, message: "여기엔 안 맞는 것 같다." };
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
  return {
    ...state,
    selectedItem: state.selectedItem === itemId ? null : itemId,
    message:
      state.selectedItem === itemId
        ? "아이템 선택을 해제했다."
        : `${ITEMS[itemId]?.name ?? itemId}(을)를 선택했다. 사용할 곳을 클릭하세요.`,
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
