import {
  createInitialState,
  formatTime,
  getBestTime,
  getElapsedSec,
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

function setState(next: GameState): void {
  state = next;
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

  const continueBtn = el("button", "btn", "이어하기") as HTMLButtonElement;
  continueBtn.disabled = true;
  continueBtn.title = "MVP에서는 지원하지 않습니다";

  screen.append(wrapButtons(startBtn, continueBtn));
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
      "눈을 뜨니 낯선 방에 갇혀 있다. 문은 굳게 잠겨 있고, 책상 위에는 낡은 메모 한 장이 놓여 있다. 방 안을 조사해 단서를 모으고 탈출하라.",
    ),
  );

  const btn = el("button", "btn btn--primary", "조사 시작") as HTMLButtonElement;
  btn.addEventListener("click", () =>
    setState({ ...state, screen: "playing", message: "방 안을 둘러보자." }),
  );
  screen.append(btn);
  shell.append(screen);
  app.append(shell);
}

function renderPlaying(): void {
  const shell = el("div", "game-shell");
  const layout = el("div", "play-layout");
  const room = el("div", "room");

  const timer = el("div", "timer", `⏱ ${formatTime(getElapsedSec(state))}`);
  room.append(timer, el("div", "room-floor"));

  for (const hs of HOTSPOTS) {
    if (hs.visible && !hs.visible(state.flags)) continue;
    const spot = el("button", `hotspot hotspot--${hs.id.split("_")[0]}`);
    spot.style.cssText = hs.style;
    spot.title = hs.label;
    spot.setAttribute("aria-label", hs.label);
    spot.addEventListener("click", () => setState(handleHotspotClick(state, hs.id)));
    room.append(spot);
  }

  const uiBar = el("div", "ui-bar");
  const left = el("div");
  left.append(el("div", "message-box", state.message || "…"));

  const inv = el("div", "inventory");
  for (let i = 0; i < 6; i++) {
    const itemId = state.inventory[i];
    if (itemId) {
      const slot = el("button", "inv-slot");
      if (state.selectedItem === itemId) slot.classList.add("inv-slot--active");
      slot.textContent = ITEMS[itemId]?.icon ?? "?";
      slot.title = ITEMS[itemId]?.name ?? itemId;
      slot.addEventListener("click", () => setState(toggleInventoryItem(state, itemId)));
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
  hintBtn.addEventListener("click", () => setState(applyHint(state)));

  const menuBtn = el("button", "btn btn--small", "메뉴") as HTMLButtonElement;
  menuBtn.addEventListener("click", () => setState({ ...state, overlay: "menu" }));

  actions.append(
    el("span", "hint-count", `힌트 ${state.hintsUsed}/${MAX_HINTS}`),
    hintBtn,
    menuBtn,
  );

  uiBar.append(left, actions);
  layout.append(room, uiBar);
  shell.append(layout);

  if (state.overlay === "safe") shell.append(renderSafeOverlay());
  if (state.overlay === "menu") shell.append(renderMenuOverlay());

  app.append(shell);
}

function renderSafeOverlay(): HTMLElement {
  const overlay = el("div", "overlay");
  const modal = el("div", "modal");
  modal.append(el("h2", "", "금고 다이얼"));

  const display = el("div", "safe-display", state.safeInput.padEnd(4, "•").replace(/ /g, "•"));
  modal.append(display);

  const pad = el("div", "safe-pad");
  for (const d of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"]) {
    const btn = el("button", "btn", d) as HTMLButtonElement;
    btn.addEventListener("click", () => {
      if (d === "C") setState(handleSafeClear(state));
      else if (d === "OK") setState(handleSafeSubmit(state));
      else setState(handleSafeDigit(state, d));
    });
    pad.append(btn);
  }
  modal.append(pad);

  const cancel = el("button", "btn btn--small", "닫기") as HTMLButtonElement;
  cancel.addEventListener("click", () => setState(handleSafeCancel(state)));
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
  close.addEventListener("click", () => setState({ ...state, overlay: null }));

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
