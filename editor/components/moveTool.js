import { state } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function moveTool() {
  state.isDrawing = false;

  state.canvases.forEach((canvas) => {
    // turn off drawing mode but allow selection for movement
    resetCanvasState(canvas);

    // Clear stale active selections
    canvas.discardActiveObject();
    canvas.requestRenderAll();

    // Reset all objects evented/selectable/locks properly
    canvas.forEachObject((o) => {
      // Optionally skip page background if you have flagged them
      console.log(
        "object type:",
        o.type,
        "selectable:",
        o.selectable,
        "evented:",
        o.evented,
        "lockMoveX:",
        o.lockMovementX,
        "lockMoveY:",
        o.lockMovementY,
        "excludeFromExport:",
        !!o.excludeFromExport
      );

      if (o.type === "i-text" || o.type === "rect" || o.type === "image") {
        // maybe skip locked backgrounds
        o.selectable = true;
        o.evented = true;
        o.lockMovementX = false;
        o.lockMovementY = false;

        // disable scaling/rotation if you want
        o.lockScalingX = true;
        o.lockScalingY = true;
        o.lockRotation = true;
        o.hasControls = false;
        o.hasBorders = true;
      } else {
        o.selectable = false;
        o.evented = false;
      }
    });

    // Restore default cursors
    canvas.defaultCursor = "move";
    canvas.hoverCursor = "move";
    canvas.moveCursor = "move";

    // Debugging — log when something is actually moved
    canvas.on("object:moving", (e) => {
      console.log("moving:", e.target.type, e.target);
    });

    canvas.requestRenderAll();
  });
}
