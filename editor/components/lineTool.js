import { fabric } from "fabric";
import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function toolLine() {
  state.canvases.forEach((canvas) => {
    let line = null;
    let startX = 0;
    let startY = 0;
    let isDrawing = false;

    resetCanvasState(canvas);

    canvas.on("mouse:down", (opt) => {
      isDrawing = true;

      state.suspendHistory = true;

      canvas.forEachObject((o) => (o.evented = false));
      const pointer = canvas.getPointer(opt.e);
      startX = pointer.x;
      startY = pointer.y;

      line = new fabric.Line([startX, startY, startX, startY], {
        stroke: "black",
        strokeWidth: 2,
        selectable: false,
        evented: false,
      });

      canvas.add(line);
      canvas.discardActiveObject();
    });

    canvas.on("mouse:move", (opt) => {
      if (!line || !isDrawing) return;
      const pointer = canvas.getPointer(opt.e);
      line.set({ x2: pointer.x, y2: pointer.y });
      canvas.requestRenderAll();
    });

    canvas.on("mouse:up", () => {
      if (!line || !isDrawing) return;

      line.set({ selectable: true, evented: true });
      canvas.setActiveObject(line);

      canvas.forEachObject((o) => {
        if (o !== line) o.evented = true;
      });

      canvas.selection = true;
      canvas.requestRenderAll();

      // Resume history
      state.suspendHistory = false;

      // Save AFTER only
      saveSnapshot(state);
      console.log("[lineTool] Saved snapshot after line");

      line = null;
      isDrawing = false;
    });
  });
}
