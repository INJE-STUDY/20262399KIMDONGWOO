import {
  createInitialState,
  handleHotspotClick,
  handleSafeDigit,
  handleSafeSubmit,
  type GameState,
} from "./Game";

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

function play(): void {
  let s: GameState = createInitialState();
  s = { ...s, screen: "playing", startTime: Date.now() };

  s = handleHotspotClick(s, "bookshelf");
  assert(s.inventory.includes("small_key"), "bookshelf should give small_key");

  s = handleHotspotClick(s, "desk_drawer");
  assert(s.flags.drawer_open, "drawer should auto-open with small_key");

  s = handleHotspotClick(s, "painting");
  s = handleHotspotClick(s, "painting");
  assert(s.flags.painting_removed, "painting should be removed after 2 clicks");

  s = handleHotspotClick(s, "safe");
  assert(s.overlay === "safe", "safe overlay should open");
  for (const d of "7391") s = handleSafeDigit(s, d);
  s = handleSafeSubmit(s);
  assert(s.inventory.includes("master_key"), "safe should give master_key");

  s = handleHotspotClick(s, "door");
  assert(s.screen === "clear", "door should auto-use master_key and clear");

  console.log("playthrough ok");
}

play();
