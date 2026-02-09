import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function textEditTool() {
  state.canvases.forEach((canvas) => {
    // ensure not in draw mode and nothing selected by default
    resetCanvasState(canvas);

    canvas.getObjects().forEach((obj) => {
      if (obj.type === "i-text" || obj.type === "textbox") {
        obj.selectable = true;
        obj.evented = true;
        obj.lockMovementX = true;
        obj.lockMovementY = true;
        obj.lockScalingX = true;
        obj.lockScalingY = true;
        obj.lockRotation = true;
        obj.hasControls = false;
        obj.hasBorders = false;
        obj.hoverCursor = "text";

        // clear old listeners
        obj.off("editing:entered");
        obj.off("editing:exited");

        // snapshot before editing starts
        obj.on("editing:entered", () => {
          console.log(
            "[textEditTool] Entered editing, saving snapshot (before)"
          );
          saveSnapshot(state);
        });

        // snapshot after editing finishes
        obj.on("editing:exited", () => {
          console.log("[textEditTool] Exited editing, saving snapshot (after)");
          saveSnapshot(state);
        });
      } else {
        obj.selectable = false;
        obj.evented = false;
      }
    });

    canvas.requestRenderAll();
  });
}
