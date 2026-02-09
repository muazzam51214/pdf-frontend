import { fabric } from "fabric";
import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function toolFreeHand() {
  state.canvases.forEach((canvas) => {
    resetCanvasState(canvas);

    // enable drawing mode for signature
    canvas.isDrawingMode = true;

    // configure brush
    const brush = new fabric.PencilBrush(canvas);
    brush.width = 3;
    brush.color = "red";
    canvas.freeDrawingBrush = brush;

    // hook snapshot to stroke completion
    canvas.on("path:created", () => {
      console.log("[freeHandTool] Stroke finished, saving snapshot");
      saveSnapshot(state);
    });
  });
}
