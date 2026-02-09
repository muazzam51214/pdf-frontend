import { state } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function selectTool() {
  state.canvases.forEach((canvas) => {
    resetCanvasState(canvas);

    canvas.forEachObject((o) => {
      o.selectable = true;
      o.evented = true;
      o.hasControls = true;
      o.hasBorders = true;
      o.lockMovementX = true;
      o.lockMovementY = true;
      o.lockScalingX = false;
      o.lockScalingY = false;
      o.lockRotation = false;
    });

    // remove custom listeners (pan/move/etc.)
    canvas.off("mouse:down");
    canvas.off("mouse:move");
    canvas.off("mouse:up");

    // set cursors
    canvas.defaultCursor = "default";
    canvas.hoverCursor = "pointer";
    canvas.moveCursor = "default";

    canvas.requestRenderAll();
  });
}
