// downloadTool.js
import { state } from "../script";
import jsPDF from "jspdf";

// --- NEW CONSTANTS/HELPER ---
const TOKEN_KEY = "pdf-editor:access_token";
const PENDING_FILE_KEY = "pdf-editor:pending_file_id";

function canvasToDataURL(canvas) {
  return canvas.toDataURL({ format: "png", multiplier: 1 });
}

export default async function downloadTool() {
  if (!state.canvases?.length) {
    alert("No file loaded.");
    return;
  }

  // -------------------------------------------------------------
  // --- GUEST AUTHENTICATION CHECK ---
  // -------------------------------------------------------------
  const token = localStorage.getItem(TOKEN_KEY);
  const fileId = state.fileId; // The ID of the currently loaded file

  if (!token) {
    const wantsToLogin = confirm(
      "To download your edited PDF, you must log in or sign up to save your work. Proceed?"
    );

    if (wantsToLogin) {
      // Store the current file ID so the login page can claim it later
      if (fileId) {
        localStorage.setItem(PENDING_FILE_KEY, fileId);
      }
      // Redirect to the signup/login page
      window.location.href = "/signup/index.html";
      return;
    } else {
      // User opted not to login, cancel download
      alert("Download cancelled. Please log in when ready to save your work.");
      return;
    }
  }
  // -------------------------------------------------------------

  // --- LOGGED-IN USER CONTINUES WITH DOWNLOAD ---

  // remember prior global/tool state
  const priorActiveTool = state.activeTool;

  // snapshot per-canvas/object interactive state to restore later
  const savedStates = state.canvases.map((canvas) => ({
    selection: canvas.selection,
    viewportTransform: canvas.viewportTransform
      ? canvas.viewportTransform.slice()
      : null,
    objects: canvas.getObjects().map((o) => ({
      hasControls: o.hasControls,
      hasBorders: o.hasBorders,
      selectable: o.selectable,
      evented: o.evented,
      lockMovementX: o.lockMovementX,
      lockMovementY: o.lockMovementY,
      lockScalingX: o.lockScalingX,
      lockScalingY: o.lockScalingY,
      lockRotation: o.lockRotation,
    })),
  }));

  try {
    // 1) Disable any active selection / interactive UI that would appear in the snapshot
    state.canvases.forEach((canvas) => {
      // discard any active selection (single or multiple)
      try {
        canvas.discardActiveObject();
        if (canvas._activeObject) canvas._activeObject = null;
      } catch (e) {}

      // disable marquee selection and drawing
      canvas.selection = false;
      canvas.isDrawingMode = false;

      // hide controls/borders and make objects non-selectable/evented temporarily
      canvas.forEachObject((o) => {
        o.hasControls = false;
        o.hasBorders = false;
        o.selectable = false;
        o.evented = false;
      });

      canvas.requestRenderAll();
    });

    // 2) Build PDF using canvas images
    const firstCanvas = state.canvases[0];
    const firstW = firstCanvas.width;
    const firstH = firstCanvas.height;

    // create jsPDF with px units so width/height match canvas pixels
    const pdf = new jsPDF({ unit: "px", format: [firstW, firstH] });

    for (let i = 0; i < state.canvases.length; i++) {
      const canvas = state.canvases[i];

      // ensure rendering is up-to-date
      canvas.renderAll();

      // use Fabric's toDataURL (renders combined lower+upper canvases)
      const dataUrl = canvasToDataURL(canvas);

      // image dimension from canvas DOM size (fabric uses .width/.height)
      const w = canvas.width;
      const h = canvas.height;

      if (i > 0) {
        pdf.addPage([w, h]);
      } else {
        // ensure first page is set to first canvas size (already set by constructor)
        // If it differs, replace page size:
        if (w !== firstW || h !== firstH) {
          // override page size by adding new page then removing first empty page:
          pdf.deletePage(1);
          pdf.addPage([w, h], 1);
        }
      }

      // draw image at 0,0 sized to page pixel dimensions
      pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
    }

    // 3) Save
    const filename =
      state.pdfFile?.name?.replace(".pdf", "-edited.pdf") || "edited.pdf";
    pdf.save(filename);
  } catch (err) {
    console.error("Save failed:", err);
    throw err;
  } finally {
    // 4) Restore previous states (important) — do this even on error
    state.canvases.forEach((canvas, ci) => {
      const saved = savedStates[ci];
      if (!saved) return;

      // restore selection/drawing and viewport
      canvas.selection = !!saved.selection;
      canvas.isDrawingMode = false;
      if (saved.viewportTransform) {
        try {
          canvas.setViewportTransform(saved.viewportTransform);
        } catch (e) {}
      }

      // restore object flags in the same order
      const objs = canvas.getObjects();
      for (let oi = 0; oi < objs.length; oi++) {
        const o = objs[oi];
        const props = saved.objects[oi];
        if (!props) continue; // shapes added/removed? skip gracefully

        o.hasControls = props.hasControls;
        o.hasBorders = props.hasBorders;
        o.selectable = props.selectable;
        o.evented = props.evented;
        o.lockMovementX = !!props.lockMovementX;
        o.lockMovementY = !!props.lockMovementY;
        o.lockScalingX = !!props.lockScalingX;
        o.lockScalingY = !!props.lockScalingY;
        o.lockRotation = !!props.lockRotation;
      }

      canvas.requestRenderAll();
    });

    // restore logical active tool & toolbar UI highlight
    state.activeTool = priorActiveTool || "select";
    document
      .querySelectorAll("#toolbar button")
      .forEach((b) =>
        b.classList.toggle("active", b.id.includes(state.activeTool))
      );
  }
}