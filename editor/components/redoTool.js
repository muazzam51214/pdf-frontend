import { restoreSnapshot, state } from "../script";

export default function redoTool() {
  if (state.historyIndex >= state.history.length - 1) {
    console.log("Nothing to redo");
    return;
  }

  state.historyIndex++;
  restoreSnapshot(state);

  console.log("Redo → restored snapshot at index", state.historyIndex);
}
