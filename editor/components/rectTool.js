import { fabric } from "fabric";
import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function rectTool() {
  state.canvases.forEach((canvas) => {
    resetCanvasState(canvas);

    let rect = null;
    let startX = 0;
    let startY = 0;
    let isDrawing = false;

    canvas.on("mouse:down", (opt) => {
      isDrawing = true;

      // Save state BEFORE rectangle starts
      saveSnapshot(state);
      console.log("[rectTool] Saved snapshot before rectangle");

      // suspend while dragging (avoid spam)
      state.suspendHistory = true;

      canvas.forEachObject((o) => (o.evented = false));

      const pointer = canvas.getPointer(opt.e);
      startX = pointer.x;
      startY = pointer.y;

      rect = new fabric.Rect({
        left: startX,
        top: startY,
        originX: "left",
        originY: "top",
        width: 0,
        height: 0,
        fill: "rgba(255,0,0,0.3)",
        stroke: "red",
        strokeWidth: 2,
        selectable: false,
        evented: false,
      });

      canvas.add(rect);
      canvas.discardActiveObject();
    });

    canvas.on("mouse:move", (opt) => {
      if (!rect || !isDrawing) return;
      const pointer = canvas.getPointer(opt.e);

      rect.set({
        left: Math.min(pointer.x, startX),
        top: Math.min(pointer.y, startY),
        width: Math.abs(pointer.x - startX),
        height: Math.abs(pointer.y - startY),
      });

      canvas.requestRenderAll();
    });

    canvas.on("mouse:up", () => {
      if (!rect || !isDrawing) return;

      rect.set({ selectable: true, evented: true });
      canvas.setActiveObject(rect);

      canvas.forEachObject((o) => {
        if (o !== rect) o.evented = true;
      });

      canvas.selection = true;
      canvas.requestRenderAll();

      // Resume history
      state.suspendHistory = false;

      // Save "after" snapshot so redo works
      saveSnapshot(state);
      console.log("[rectTool] Saved snapshot after rectangle");

      rect = null;
      isDrawing = false;
    });
  });
}
