import { fabric } from "fabric";
import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function circleTool() {
  state.canvases.forEach((canvas) => {
    let circle = null;
    let startX = 0;
    let startY = 0;
    let isDrawing = false;

    resetCanvasState(canvas);

    canvas.on("mouse:down", (opt) => {
      isDrawing = true;

      // Save snapshot BEFORE drawing
      saveSnapshot(state);
      console.log("[circleTool] Saved snapshot before circle");

      state.suspendHistory = true;

      canvas.forEachObject((o) => (o.evented = false));

      const pointer = canvas.getPointer(opt.e);
      startX = pointer.x;
      startY = pointer.y;

      circle = new fabric.Circle({
        left: startX,
        top: startY,
        originX: "left",
        originY: "top",
        radius: 0,
        fill: "rgba(0,0,255,0.3)",
        stroke: "blue",
        strokeWidth: 2,
        selectable: false,
        evented: false,
      });

      canvas.add(circle);
      canvas.discardActiveObject();
    });

    canvas.on("mouse:move", (opt) => {
      if (!circle || !isDrawing) return;
      const pointer = canvas.getPointer(opt.e);

      const width = Math.abs(pointer.x - startX);
      const height = Math.abs(pointer.y - startY);
      const radius = Math.max(width, height) / 2;

      const left = Math.min(startX, pointer.x);
      const top = Math.min(startY, pointer.y);

      circle.set({
        left,
        top,
        originX: "left",
        originY: "top",
        radius,
      });

      circle.setCoords();
      canvas.requestRenderAll();
    });

    canvas.on("mouse:up", () => {
      if (!circle || !isDrawing) return;

      circle.set({ selectable: true, evented: true });
      circle.setCoords();
      canvas.setActiveObject(circle);

      canvas.forEachObject((o) => {
        if (o !== circle) o.evented = true;
      });

      canvas.selection = true;
      canvas.requestRenderAll();

      // Resume history
      state.suspendHistory = false;

      // Save snapshot AFTER circle
      saveSnapshot(state);
      console.log("[circleTool] Saved snapshot after circle");

      circle = null;
      isDrawing = false;
    });
  });
}
