import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function deleteTool() {
  const cursorSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12">
      <rect width="12" height="12" fill="white" stroke="black" stroke-width="1"/>
    </svg>
  `;
  const cursorUrl = `url('data:image/svg+xml;utf8,${encodeURIComponent(
    cursorSvg
  )}') 6 6, auto`;

  state.canvases.forEach((canvas) => {
    resetCanvasState(canvas);

    // set cursors
    canvas.defaultCursor = cursorUrl;
    canvas.hoverCursor = cursorUrl;
    canvas.moveCursor = cursorUrl;

    canvas.on("mouse:down", (opt) => {
      const target = opt.target;
      if (!target) return;

      // remove target(s)
      if (target.type === "activeSelection") {
        // activeSelection contains multiple objects
        target.forEachObject((obj) => canvas.remove(obj));
      } else {
        canvas.remove(target);
      }

      // clear selection and render
      canvas.discardActiveObject();
      canvas.requestRenderAll();

      // save a single snapshot AFTER deletion so undo restores it
      saveSnapshot(state);
      console.log("[deleteTool] Saved snapshot after delete");
    });
  });
}
