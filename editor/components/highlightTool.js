import { state, saveSnapshot } from "../script";
import { fabric } from "fabric";
import { resetCanvasState } from "./resetCanvasState";

export default function toolHighlight() {
  state.canvases.forEach((canvas) => {
    let highlight = null;
    let startX = 0;
    let startY = 0;
    let isDrawing = false;

    resetCanvasState(canvas);

    canvas.on("mouse:down", (opt) => {
      isDrawing = true;

      // snapshot BEFORE drawing
      saveSnapshot(state);

      const pointer = canvas.getPointer(opt.e);
      startX = pointer.x;
      startY = pointer.y;

      highlight = new fabric.Rect({
        left: startX,
        top: startY,
        originX: "left",
        originY: "top",
        width: 0,
        height: 0,
        fill: "rgba(255,255,0,0.4)",
        stroke: "yellow",
        strokeWidth: 1,
        selectable: false,
        evented: false,
      });

      canvas.add(highlight);
      canvas.discardActiveObject();
    });

    canvas.on("mouse:move", (opt) => {
      if (!highlight || !isDrawing) return;
      const pointer = canvas.getPointer(opt.e);
      highlight.set({
        left: Math.min(pointer.x, startX),
        top: Math.min(pointer.y, startY),
        width: Math.abs(pointer.x - startX),
        height: Math.abs(pointer.y - startY),
      });
      canvas.requestRenderAll();
    });

    canvas.on("mouse:up", () => {
      if (!highlight || !isDrawing) return;

      // Make highlight selectable but non-resizable
      highlight.set({
        selectable: true,
        evented: true,
        hasControls: false,
        hasBorders: true,
        lockScalingX: true,
        lockScalingY: true,
        lockRotation: true,
      });

      highlight.setCoords(); // update bounding box

      canvas.setActiveObject(highlight);
      canvas.selection = true;
      canvas.requestRenderAll();

      // snapshot AFTER drawing
      saveSnapshot(state);

      highlight = null;
      isDrawing = false;
    });
  });
}
