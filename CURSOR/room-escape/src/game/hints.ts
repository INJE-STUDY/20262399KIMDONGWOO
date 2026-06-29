import { HINTS, MAX_HINTS, type GameState, type HintContext } from "./types";
import { getElapsedSec } from "./Game";

export function getNextHint(state: GameState): string | null {
  if (state.hintsUsed >= MAX_HINTS) return null;

  const ctx: HintContext = {
    flags: state.flags,
    inventory: state.inventory,
    elapsedSec: getElapsedSec(state),
    clickCount: state.clickCount,
  };

  const hint = HINTS.find(
    (h) => !state.shownHintIds.includes(h.id) && h.condition(ctx),
  );

  return hint?.text ?? null;
}

export function applyHint(state: GameState): GameState {
  const text = getNextHint(state);
  if (!text) {
    return {
      ...state,
      message:
        state.hintsUsed >= MAX_HINTS
          ? "더 이상 힌트가 없다."
          : "아직 줄 힌트가 없다. 방을 더 둘러보자.",
    };
  }

  const hintId = HINTS.find((h) => h.text === text)?.id;
  return {
    ...state,
    hintsUsed: state.hintsUsed + 1,
    shownHintIds: hintId ? [...state.shownHintIds, hintId] : state.shownHintIds,
    message: `💡 힌트: ${text}`,
  };
}
