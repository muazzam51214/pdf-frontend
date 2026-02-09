import { fabric } from "fabric";
import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function signTool() {
  state.canvases.forEach((canvas) => {
    // reset baseline state (clears cursors, listeners, etc.)
    resetCanvasState(canvas);

    // enable drawing mode for signature
    canvas.isDrawingMode = true;

    // configure brush
    canvas.freeHandBrush = new fabric.PencilBrush(canvas);
    canvas.freeHandBrush.width = 2;
    canvas.freeHandBrush.color = "black";

    // clear old listeners to avoid duplicates
    canvas.off("path:created");

    // save AFTER each stroke
    canvas.on("path:created", () => {
      console.log("[signTool] Stroke finished, saving snapshot");
      saveSnapshot(state);
    });
  });
}
