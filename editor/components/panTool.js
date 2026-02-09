import { state } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function panTool() {
  state.canvases.forEach((canvas) => {
    resetCanvasState(canvas);

    canvas.on("mouse:down", (opt) => {
      const evt = opt.e;
      canvas.isDragging = true;
      canvas.selection = false;
      canvas.lastPosX = evt.clientX;
      canvas.lastPosY = evt.clientY;
    });

    canvas.on("mouse:move", (opt) => {
      if (canvas.isDragging) {
        const e = opt.e;
        const vpt = canvas.viewportTransform;
        vpt[4] += e.clientX - canvas.lastPosX;
        vpt[5] += e.clientY - canvas.lastPosY;
        canvas.requestRenderAll();
        canvas.lastPosX = e.clientX;
        canvas.lastPosY = e.clientY;
      }
    });

    canvas.on("mouse:up", () => {
      canvas.setViewportTransform(canvas.viewportTransform);
      canvas.isDragging = false;
      canvas.selection = true;
    });
  });
}
