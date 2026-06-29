import {
  createInitialState,
  formatTime,
  getBestTime,
  getElapsedSec,
  getProgressSteps,
  handleHotspotClick,
  handleSafeCancel,
  handleSafeClear,
  handleSafeDigit,
  handleSafeSubmit,
  hasClearedBefore,
  resetPlayState,
  toggleInventoryItem,
  type GameState,
} from "./game/Game";
import { HOTSPOTS } from "./game/hotspots";
import { applyHint } from "./game/hints";
import { ITEMS, MAX_HINTS } from "./game/types";

let state: GameState = createInitialState();
let timerId: number | null = null;

const app = document.getElementById("app")!;

function setState(updater: GameState | ((prev: GameState) => GameState)): void {
  state = typeof updater === "function" ? updater(state) : updater;
  render();
}

function startTimer(): void {
  stopTimer();
  timerId = window.setInterval(() => {
    if (state.screen === "playing" && !state.overlay) {
      renderTimerOnly();
    }
  }, 1000);
}

function stopTimer(): void {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function renderTimerOnly(): void {
  const el = document.querySelector(".timer");
  if (el) el.textContent = `⏱ ${formatTime(getElapsedSec(state))}`;
}

function render(): void {
  app.innerHTML = "";

  switch (state.screen) {
    case "title":
      renderTitle();
      stopTimer();
      break;
    case "intro":
      renderIntro();
      stopTimer();
      break;
    case "playing":
      renderPlaying();
      startTimer();
      break;
    case "clear":
      renderClear();
      stopTimer();
      break;
  }
}

function renderTitle(): void {
  const cleared = hasClearedBefore();
  const best = getBestTime();
  const shell = el("div", "game-shell");
  const screen = el("div", "screen screen--title");

  screen.append(
    el("h1", "", "한 방 탈출"),
    el("p", "", "잠긴 방에서 단서를 모아 탈출하세요"),
  );

  if (cleared && best !== null) {
    screen.append(el("p", "", `최고 기록: ${formatTime(best)}`));
  }

  const startBtn = el("button", "btn btn--primary", "시작") as HTMLButtonElement;
  startBtn.addEventListener("click", () => setState(resetPlayState()));

  screen.append(wrapButtons(startBtn));
  shell.append(screen);
  app.append(shell);
}

function renderIntro(): void {
  const shell = el("div", "game-shell");
  const screen = el("div", "screen screen--intro");

  screen.append(
    el("h2", "", "어둠 속에서…"),
    el(
      "p",
      "intro-text",
      "눈을 뜨니 낯선 방에 갇혀 있다. 문은 굳게 잠겨 있고, 책상 위에는 낡은 메모가 있다. 방 안을 클릭해 조사하고, 아이템은 인벤토리에서 선택해 사용할 수 있다.",
    ),
    el("p", "intro-tip", "💡 아이템을 얻은 뒤에는 해당 오브젝트를 다시 클릭하면 자동으로 사용됩니다."),
  );

  const btn = el("button", "btn btn--primary", "조사 시작") as HTMLButtonElement;
  btn.addEventListener("click", () =>
    setState((prev) => ({
      ...prev,
      screen: "playing",
      message: "책장을 조사하면 무언가 나올 것 같다. 메모도 읽어보자.",
    })),
  );
  screen.append(btn);
  shell.append(screen);
  app.append(shell);
}

function renderPlaying(): void {
  const shell = el("div", "game-shell");
  const layout = el("div", "play-layout");
  const roomWrap = el("div", "room-wrap");

  const room = el("div", "room");
  const timer = el("div", "timer", `⏱ ${formatTime(getElapsedSec(state))}`);
  room.append(timer, el("div", "room-floor"));

  const sorted = [...HOTSPOTS].sort((a, b) => a.zIndex - b.zIndex);
  for (const hs of sorted) {
    if (hs.visible && !hs.visible(state.flags)) continue;

    const spot = el("button", `hotspot hotspot--${hs.id}`);
    spot.style.cssText = `${hs.style};z-index:${hs.zIndex}`;
    spot.title = hs.label;

    const tag = el("span", "hotspot-tag", `${hs.emoji} ${hs.label}`);
    spot.append(tag);
    spot.setAttribute("aria-label", hs.label);
    spot.addEventListener("click", (e) => {
      e.stopPropagation();
      setState((prev) => handleHotspotClick(prev, hs.id));
    });
    room.append(spot);
  }

  const progress = el("aside", "progress-panel");
  progress.append(el("h3", "", "진행"));
  const list = el("ul", "progress-list");
  for (const step of getProgressSteps(state)) {
    const li = el("li", step.done ? "progress-item progress-item--done" : "progress-item");
    li.textContent = (step.done ? "✓ " : "○ ") + step.label;
    list.append(li);
  }
  progress.append(list);

  roomWrap.append(room, progress);

  const uiBar = el("div", "ui-bar");
  const left = el("div", "ui-left");

  if (state.selectedItem) {
    const sel = el(
      "div",
      "selected-banner",
      `사용 중: ${ITEMS[state.selectedItem]?.icon ?? ""} ${ITEMS[state.selectedItem]?.name ?? state.selectedItem}`,
    );
    left.append(sel);
  }

  left.append(el("div", "message-box", state.message || "방 안을 조사하세요."));

  const inv = el("div", "inventory");
  for (let i = 0; i < 6; i++) {
    const itemId = state.inventory[i];
    if (itemId) {
      const slot = el("button", "inv-slot");
      if (state.selectedItem === itemId) slot.classList.add("inv-slot--active");
      slot.textContent = ITEMS[itemId]?.icon ?? "?";
      slot.title = ITEMS[itemId]?.name ?? itemId;
      slot.addEventListener("click", () => setState((prev) => toggleInventoryItem(prev, itemId)));
      inv.append(slot);
    } else {
      inv.append(el("div", "inv-slot inv-slot--empty"));
    }
  }
  left.append(inv);

  const actions = el("div", "ui-actions");
  const hintBtn = el(
    "button",
    "btn btn--small",
    `힌트 (${MAX_HINTS - state.hintsUsed})`,
  ) as HTMLButtonElement;
  hintBtn.disabled = state.hintsUsed >= MAX_HINTS;
  hintBtn.addEventListener("click", () => setState((prev) => applyHint(prev)));

  const menuBtn = el("button", "btn btn--small", "메뉴") as HTMLButtonElement;
  menuBtn.addEventListener("click", () => setState((prev) => ({ ...prev, overlay: "menu" })));

  actions.append(hintBtn, menuBtn);
  uiBar.append(left, actions);
  layout.append(roomWrap, uiBar);
  shell.append(layout);

  if (state.overlay === "safe") shell.append(renderSafeOverlay());
  if (state.overlay === "menu") shell.append(renderMenuOverlay());

  app.append(shell);
}

function renderSafeOverlay(): HTMLElement {
  const overlay = el("div", "overlay");
  const modal = el("div", "modal");
  modal.append(el("h2", "", "금고 다이얼"));
  modal.append(el("p", "safe-hint", "4자리 숫자를 입력하세요."));

  const display = el("div", "safe-display");
  const updateDisplay = (): void => {
    const filled = state.safeInput;
    const blanks = "•".repeat(Math.max(0, 4 - filled.length));
    display.textContent = filled + blanks;
  };
  updateDisplay();

  modal.append(display);

  const pad = el("div", "safe-pad");
  for (const d of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"]) {
    const btn = el("button", "btn", d) as HTMLButtonElement;
    btn.addEventListener("click", () => {
      setState((prev) => {
        let next = prev;
        if (d === "C") next = handleSafeClear(prev);
        else if (d === "OK") next = handleSafeSubmit(prev);
        else next = handleSafeDigit(prev, d);
        return next;
      });
    });
    pad.append(btn);
  }
  modal.append(pad);

  const cancel = el("button", "btn btn--small", "닫기") as HTMLButtonElement;
  cancel.addEventListener("click", () => setState((prev) => handleSafeCancel(prev)));
  const actions = el("div", "modal-actions");
  actions.append(cancel);
  modal.append(actions);
  overlay.append(modal);
  return overlay;
}

function renderMenuOverlay(): HTMLElement {
  const overlay = el("div", "overlay");
  const modal = el("div", "modal");
  modal.append(el("h2", "", "메뉴"));

  const restart = el("button", "btn", "재시작") as HTMLButtonElement;
  restart.addEventListener("click", () => setState(resetPlayState()));

  const quit = el("button", "btn", "타이틀로") as HTMLButtonElement;
  quit.addEventListener("click", () => setState(createInitialState()));

  const close = el("button", "btn btn--small", "닫기") as HTMLButtonElement;
  close.addEventListener("click", () => setState((prev) => ({ ...prev, overlay: null })));

  const actions = el("div", "modal-actions");
  actions.append(restart, quit, close);
  modal.append(actions);
  overlay.append(modal);
  return overlay;
}

function renderClear(): void {
  const shell = el("div", "game-shell");
  const screen = el("div", "screen screen--title");
  const time = state.clearTime ?? 0;
  const best = getBestTime();

  screen.append(
    el("h1", "", "탈출 성공!"),
    el("p", "", "드디어 밖으로 나올 수 있게 되었다."),
    el("div", "clear-stats", `플레이 시간: ${formatTime(time)}`),
  );

  if (best !== null) {
    screen.append(el("p", "", `최고 기록: ${formatTime(best)}`));
  }

  const retry = el("button", "btn btn--primary", "다시 하기") as HTMLButtonElement;
  retry.addEventListener("click", () => setState(resetPlayState()));

  const title = el("button", "btn", "타이틀로") as HTMLButtonElement;
  title.addEventListener("click", () => setState(createInitialState()));

  screen.append(wrapButtons(retry, title));
  shell.append(screen);
  app.append(shell);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function wrapButtons(...buttons: HTMLElement[]): HTMLElement {
  const wrap = el("div");
  wrap.style.display = "flex";
  wrap.style.gap = "12px";
  wrap.style.justifyContent = "center";
  buttons.forEach((b) => wrap.append(b));
  return wrap;
}

render();
