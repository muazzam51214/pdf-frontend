import { restoreSnapshot, state } from "../script";

export default function undoTool() {
  // stop at baseline
  if (state.historyIndex <= 0) {
    console.log("Nothing to undo (baseline reached)");
    return;
  }

  // move pointer back and restore
  state.historyIndex--;
  restoreSnapshot(state);

  console.log("Undo → restored snapshot at index", state.historyIndex);
}
