import { fabric } from "fabric";

import circleTool from "./circleTool";
import deleteTool from "./deleteTool";
import fitTool from "./fitTool";
import rectTool from "./rectTool";
import toolHighlight from "./highlightTool";
import toolLine from "./lineTool";
import toolFreeHand from "./freehandTool";
import moveTool from "./moveTool";
import printTool from "./printTool";
import selectTool from "./selectTool";
import toolInsertText from "./insetTextTool";
import textEditTool from "./editTextTool";
import redoTool from "./redoTool";
import undoTool from "./undoTool";
import { layerDownTool, layerUpTool } from "./layerControlTool";
import signTool from "./signTool";
import saveTool from "./saveTool";
import downloadTool from "./downloadTool";

// ---- Toolbar Initialization ----
export function initializeToolbarBindings(state, ui) {
  const tools = [
    { btn: ui.selectBtn, action: () => selectTool() },
    { btn: ui.moveBtn, action: () => moveTool() },
    { btn: ui.textBtn, action: () => toolInsertText() },
    { btn: ui.textEditBtn, action: () => textEditTool() },
    { btn: ui.lineBtn, action: () => toolLine() },
    { btn: ui.rectBtn, action: () => rectTool() },
    { btn: ui.circleBtn, action: () => circleTool() },
    { btn: ui.highlightBtn, action: () => toolHighlight() },
    { btn: ui.deleteBtn, action: () => deleteTool() },
    { btn: ui.undoBtn, action: () => undoTool() },
    { btn: ui.redoBtn, action: () => redoTool() },
    { btn: ui.signBtn, action: () => signTool() },
    { btn: ui.freehandBtn, action: () => toolFreeHand() },
    { btn: ui.panBtn, action: () => panTool() },
    { btn: ui.fitBtn, action: () => fitTool() },
    { btn: ui.printBtn, action: () => printTool() },
    { btn: ui.layerUpBtn, action: () => layerUpTool() },
    { btn: ui.layerDownBtn, action: () => layerDownTool() },
    { btn: ui.saveBtn, action: () => saveTool() },
    { btn: ui.downloadBtn, action: () => downloadTool() },
  ];

  // Attach click handlers dynamically
  tools.forEach(({ btn, action }) => {
    if (!btn) return;
    btn.onclick = () => {
      ui.toolbar
        .querySelectorAll("button")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      action();
    };
  });

  // ---- Image Upload ----
  ui.imgInput.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (f) => {
      fabric.Image.fromURL(f.target.result, (img) => {
        img.scaleToWidth(150);
        img.lockUniScaling = true;

        state.canvases.forEach((c) => {
          img.clone((clonedImg) => {
            c.add(clonedImg);
            c.requestRenderAll();
          });
        });

        forceSnapshot();
      });
    };
    reader.readAsDataURL(file);
  };

  // ---- PDF Search ----
  // Add this to your main file or toolbar initialization
  ui.searchInput.addEventListener("input", (e) => {
    const term = e.target.value.trim().toLowerCase();

    state.canvases.forEach((canvas, pageIndex) => {
      canvas.getObjects("i-text").forEach((textObj) => {
        const text = textObj.text?.toLowerCase() || "";
        if (term && text.includes(term)) {
          // Highlight matched text
          textObj.set({
            backgroundColor: "yellow",
          });
        } else {
          // Reset style
          textObj.set({
            backgroundColor: "",
          });
        }
      });

      canvas.requestRenderAll();

      // Optional: Scroll first match into view
      if (term) {
        const firstMatch = canvas
          .getObjects("i-text")
          .find((obj) => (obj.text || "").toLowerCase().includes(term));
        if (firstMatch) {
          const pageEl = ui.container.children[pageIndex];
          pageEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    });
  });
}
