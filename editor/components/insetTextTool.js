import { fabric } from "fabric";
import { state, saveSnapshot } from "../script";
import { resetCanvasState } from "./resetCanvasState";

export default function toolInsertText() {
  state.canvases.forEach((canvas) => {
    resetCanvasState(canvas);

    const handler = (opt) => {
      // Save BEFORE adding text
      saveSnapshot(state);
      state.suspendHistory = true;

      // disable interaction on existing objects during placement
      canvas.forEachObject((o) => (o.evented = false));

      const pointer = canvas.getPointer(opt.e);

      const textbox = new fabric.Textbox("Enter text", {
        left: pointer.x,
        top: pointer.y,
        fontSize: 16,
        fill: "#000",
        editable: true,
        width: 100,
      });

      canvas.add(textbox);
      canvas.setActiveObject(textbox);

      // re-enable interactions
      canvas.forEachObject((o) => (o.evented = true));
      canvas.selection = true;
      canvas.requestRenderAll();

      // immediately enter editing mode
      textbox.enterEditing();
      textbox.hiddenTextarea?.focus();

      // Resume history
      state.suspendHistory = false;

      // Save AFTER text is added
      saveSnapshot(state);
      console.log("[insertTextTool] Snapshot saved before + after text");

      // remove handler after first use
      canvas.off("mouse:down", handler);
    };

    canvas.on("mouse:down", handler);
  });
}
