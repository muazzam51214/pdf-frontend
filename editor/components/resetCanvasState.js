export function resetCanvasState(canvas) {
  canvas.isDrawingMode = false;
  canvas.selection = false;
  canvas.discardActiveObject();
  canvas.off("mouse:down");
  canvas.off("mouse:move");
  canvas.off("mouse:up");
  canvas.defaultCursor = "default";
  canvas.hoverCursor = "move";
  canvas.moveCursor = "move";
}
