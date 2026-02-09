import { fabric } from "fabric";
import { initializeToolbarBindings } from "./components/toolbar";
import { handleToolsToggle } from "./components/handleToolsToggleUtil";
import { fileUpload } from "./components/upload";
import { flagsToCss } from "./components/bitMaskUtil";

export const ui = {
  circleBtn: document.querySelector("#btn-circle"),
  container: document.querySelector("#pdf-container"),
  deleteBtn: document.querySelector("#btn-delete"),
  fileInput: document.querySelector("#pdf-file"),
  fitBtn: document.querySelector("#btn-fit"),
  freehandBtn: document.querySelector("#btn-freehand"),
  highlightBtn: document.querySelector("#btn-highlight"),
  imgInput: document.querySelector("#img-file"),
  lineBtn: document.querySelector("#btn-line"),
  moveBtn: document.querySelector("#btn-move"),
  panBtn: document.querySelector("#btn-pan"),
  printBtn: document.querySelector("#btn-print"),
  rectBtn: document.querySelector("#btn-rect"),
  redoBtn: document.querySelector("#btn-redo"),
  saveBtn: document.querySelector("#btn-save"),
  downloadBtn: document.querySelector("#btn-download"),
  searchInput: document.querySelector("#search-input"),
  selectBtn: document.querySelector("#btn-select"),
  signBtn: document.querySelector("#btn-sign"),
  textBtn: document.querySelector("#btn-text"),
  toolbar: document.querySelector("#toolbar"),
  toolButtons: Array.from(document.querySelectorAll("#toolbar .tool")),
  textEditBtn: document.querySelector("#btn-edit-text"),
  undoBtn: document.querySelector("#btn-undo"),
  uploadBtn: document.querySelector('label[for="pdf-file"]'),
};

export const state = {
  canvases: [],
  currentPage: 1,
  fileId: null,
  pdfFile: null,
  pdfjsObj: null,
  uploading: false,
  activeTool: "select",

  // for book like undo redo history tools
  history: [], // array of snapshots
  historyIndex: -1, // current pointer into history
  historyLimit: 100, // max steps
  suspendHistory: false,
};

// File Upload / Save Buttons
ui.saveBtn.style.display = "none";
ui.downloadBtn.style.display = "none";
ui.uploadBtn.style.display = "inline-block";
ui.fileInput.addEventListener("change", (e) => fileUpload(e, state, ui));

const authToken = localStorage.getItem("pdf-editor:access_token");
if (authToken) {
  console.log("Authenticated");
}
// else {
//   window.location.href = "/login/index.html";
// }

// Toolbar Initialization
initializeToolbarBindings(state, ui);

// Disable tool when no doc is uploaded
handleToolsToggle(ui, false);

/**
 * Renders PDF pages using Fabric.js only, based on server-provided metadata.
 * @param {Array} metadata - Array of pages with text blocks and page dimensions
 */
export async function renderPdf(metadata) {
  ui.container.innerHTML = "";
  state.canvases = [];

  for (const pageData of metadata) {
    const pageWidth = pageData.width;
    const pageHeight = pageData.height;

    // Wrapper div
    const wrapper = document.createElement("div");
    wrapper.style.position = "relative";
    wrapper.style.margin = "1rem auto";
    wrapper.style.boxShadow = "0px 0px 4px #000";
    wrapper.style.width = `${pageWidth}px`;
    wrapper.style.height = `${pageHeight}px`;

    // Fabric.js overlay for editable content
    const overlay = document.createElement("canvas");
    overlay.width = pageWidth;
    overlay.height = pageHeight;
    overlay.style.position = "absolute";
    overlay.style.top = "0";
    overlay.style.left = "0";
    wrapper.appendChild(overlay);

    const fabricCanvas = new fabric.Canvas(overlay, {
      selection: false,
      preserveObjectStacking: true,
    });

    // Drawing blocks (rectangles, etc.)
    if (pageData.drawing_blocks) {
      for (const block of pageData.drawing_blocks) {
        if (block.type === "rect") {
          const [x0, y0, x1, y1] = block.rect;
          const dashArray = block.dashes
            ? block.dashes.replace(/\s.*$/, "")
            : "[]";
          const strokeWidth = block.width || 1;

          const rect = new fabric.Rect({
            left: Math.min(x0, x1) - strokeWidth / 2,
            top: Math.min(y0, y1) - strokeWidth / 2,
            width: Math.abs(x1 - x0),
            height: Math.abs(y1 - y0),
            fill: block.fill || "transparent",
            stroke: block.color || "transparent",
            strokeWidth: strokeWidth,
            strokeUniform: true,
            strokeDashArray: JSON.parse(dashArray),
            strokeLineCap: block.line_cap ? block.line_cap[0] : "butt",
            strokeLineJoin: block.line_join || "miter",
            opacity: block.stroke_opacity || 1.0,
            selectable: false,
            evented: false,
          });
          fabricCanvas.add(rect);
        }
      }
    }

    // Add images
    const imagePromises = pageData.images_data.map((imgData) => {
      return new Promise((resolve) => {
        fabric.Image.fromURL(
          `data:image/${imgData.format};base64,${imgData.data}`,
          (img) => {
            const drawWidth = imgData.x1 - imgData.x0;
            const drawHeight = imgData.y1 - imgData.y0;

            img.set({
              left: imgData.x0,
              top: imgData.y1,
              scaleX: drawWidth / img.width,
              scaleY: drawHeight / img.height,
              originX: "left",
              originY: "top",
              selectable: false,
              evented: false,
            });
            fabricCanvas.add(img);
            resolve();
          }
        );
      });
    });

    await Promise.all(imagePromises);

    // Add text blocks
    for (const block of pageData.text_spans) {
      if (!block.text.trim()) continue;

      const css = flagsToCss(block.flags);

      const text = new fabric.IText(block.text, {
        top: block.y0,
        left: block.x0,
        fontSize: block.font_size,
        fontFamily: css.fontFamily || block.font_family || "Arial",
        fontWeight: css.fontWeight,
        fontStyle: css.fontStyle,
        textDecoration: css.textDecoration,
        fill: block.color || "#000",
        width: block.x1 - block.x0,
        selectable: false,
        evented: false,
      });
      fabricCanvas.add(text);
    }

    // Render all objects at once for better performance
    fabricCanvas.renderAll();

    ui.container.appendChild(wrapper);
    state.canvases.push(fabricCanvas);
    console.log("Rendered Fabric.js metadata snapshot:", takeSnapshot(state));

    if (state.history.length === 0) {
      saveSnapshot(state);
      console.log("Baseline snapshot stored at index 0");
    }
  }
}

export function takeSnapshot(state) {
  const snapshot = {
    canvases: state.canvases.map((canvas) => canvas.toJSON()),
  };

  console.log("Snapshot taken for debugging:", snapshot);
  return snapshot;
}

export function saveSnapshot(state) {
  if (state.suspendHistory) return;

  // if we undid and then draw → drop "future" states
  if (state.historyIndex < state.history.length - 1) {
    state.history = state.history.slice(0, state.historyIndex + 1);
  }

  // cap history length
  if (state.history.length >= state.historyLimit) {
    state.history.shift();
    state.historyIndex--;
  }

  state.history.push({
    canvases: state.canvases.map((canvas) => canvas.toJSON()),
  });
  state.historyIndex = state.history.length - 1;

  console.log("Snapshot saved at index:", state.historyIndex);
}

export function restoreSnapshot(state) {
  const snapshot = state.history[state.historyIndex];
  if (!snapshot) {
    console.warn("No snapshot at index", state.historyIndex);
    return;
  }

  snapshot.canvases.forEach((json, i) => {
    const canvas = state.canvases[i];
    if (!canvas) return;

    canvas.loadFromJSON(json, () => {
      canvas.renderAll();
    });
  });
}

const TEMP_FILE_KEY = "pdf-editor:temp_file_for_upload";
async function autoUploadTempFile(state, ui) {
  const params = new URLSearchParams(window.location.search);
  const shouldAutoUpload = params.get("autoUpload") === "true";
  const fileDataString = sessionStorage.getItem(TEMP_FILE_KEY);

  if (shouldAutoUpload && fileDataString) {
    // Clear the flag and data immediately
    params.delete("autoUpload");
    window.history.replaceState({}, document.title, window.location.pathname);
    sessionStorage.removeItem(TEMP_FILE_KEY);

    try {
      const fileData = JSON.parse(fileDataString);

      // Reconstruct the File object from the Data URL
      const mimeType = fileData.type || "application/pdf";
      const dataUrl = fileData.dataUrl;
      const filename = fileData.name || "document.pdf";

      // Utility function to convert Data URL to Blob (needed for FormData)
      const dataURLtoBlob = (dataurl) => {
        const arr = dataurl.split(","),
          mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        return new Blob([u8arr], { type: mime });
      };

      const blob = dataURLtoBlob(dataUrl);
      const file = new File([blob], filename, { type: mimeType });

      // Call your file upload utility function (it needs to be modified
      // to accept a File object directly instead of an event).
      // NOTE: Assuming your fileUpload function can be refactored slightly.

      // --- SIMULATING FILE INPUT CHANGE ---
      // The simplest way without refactoring fileUpload: trigger the actual file input change.
      // This is the "auto click" method you asked for, but slightly cleaner.

      // We'll have to manually create a FileList and assign it to the input.
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      ui.fileInput.files = dataTransfer.files;

      // Manually trigger the 'change' event to use your existing fileUpload logic
      ui.fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (e) {
      console.error("Auto upload failed:", e);
      alert("Failed to load PDF data from previous page.");
    }
  }
}
const PENDING_FILE_KEY = "pdf-editor:pending_file_id";
export async function bootstrapEditor(state, ui) {
  const params = new URLSearchParams(window.location.search);
  let fileId = params.get("fileId");

  // Check local storage for a pending file if none is in the URL
  if (!fileId) {
    fileId = localStorage.getItem(PENDING_FILE_KEY);
  }

  await autoUploadTempFile(state, ui);

  fileId = params.get("fileId") || localStorage.getItem(PENDING_FILE_KEY);

  if (!fileId) return; // Nothing to load

  state.fileId = fileId;

  try {
    // --- CHANGE 1: Token is now OPTIONAL ---
    const token = localStorage.getItem("pdf-editor:access_token");
    // REMOVE: if (!token) throw new Error("User not authenticated. Please log in.");

    // --- CHANGE 2: Conditionally build headers ---
    const headers = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    // ------------------------------------------

    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/files/${fileId}`,
      { headers } // Use the conditionally built headers
    );

    // --- IMPORTANT: Handle backend 403 response for unauthorized access to an owned file ---
    if (res.status === 403) {
      // This file is owned by someone else, and the current guest/user doesn't match.
      localStorage.removeItem(PENDING_FILE_KEY); // Clear the ID as it's restricted
      throw new Error(
        "Access denied. This file is owned and cannot be accessed."
      );
    }

    if (!res.ok) throw new Error(`Failed to load file: ${res.status}`);

    const json = await res.json();

    if (!json.data || !json.data.file) {
      throw new Error("Malformed response");
    }

    // --- Successful Load Logic ---

    // Ensure the ID is consistently tracked after successful load
    localStorage.setItem(PENDING_FILE_KEY, fileId);

    const fileData = json.data.file;

    // ... (rest of the normalization and rendering logic remains the same) ...

    let edits = fileData.edits ?? {};
    // FIX: Check if the edits are wrapped in a "canvases" property
    if (edits.canvases && Array.isArray(edits.canvases)) {
      edits = edits.canvases;
    }
    // Fallback for legacy data (if any)
    else if (!Array.isArray(edits)) {
      edits = Object.keys(edits).length ? [edits] : [];
    }

    let parsedJSON = fileData.parsed_json ?? fileData.parsedJSON ?? [];

    if (!Array.isArray(parsedJSON)) parsedJSON = [parsedJSON];

    ui.container.innerHTML = "";
    state.canvases = [];

    if (edits.length > 0) {
      edits.forEach((edit, index) => {
        const canvasJSON = edit?.canvasJSON ?? edit;
        if (!canvasJSON || typeof canvasJSON !== "object") {
          console.warn(
            `[bootstrapEditor] Skipping malformed edit[${index}]`,
            edit
          );
          return;
        }

        const width = canvasJSON.width ?? canvasJSON.objects?.[0]?.width ?? 800;
        const height =
          canvasJSON.height ?? canvasJSON.objects?.[0]?.height ?? 1100;

        const wrapper = document.createElement("div");
        wrapper.style.position = "relative";
        wrapper.style.margin = "1rem auto";
        wrapper.style.boxShadow = "0px 0px 4px #000";
        wrapper.style.width = `${width}px`;
        wrapper.style.height = `${height}px`;

        const overlay = document.createElement("canvas");
        overlay.width = width;
        overlay.height = height;
        overlay.style.position = "absolute";
        overlay.style.top = "0";
        overlay.style.left = "0";
        wrapper.appendChild(overlay);

        const canvas = new fabric.Canvas(overlay, { selection: false });
        canvas.loadFromJSON(canvasJSON, () => canvas.renderAll());

        state.canvases.push(canvas);
        ui.container.appendChild(wrapper);
      });

      console.log("Restored saved edits for file:", fileId);
      console.log("Restored saved edits for file:", fileId);
    } else if (parsedJSON.length > 0) {
      await renderPdf(parsedJSON);
      console.log("Rendered baseline parse for file:", fileId);
    } else {
      console.log("No edits or parsed pages yet. Waiting for user action.");
      ui.container.textContent =
        "No content yet. Please start editing your PDF.";
    }

    handleToolsToggle(ui, true);
    ui.uploadBtn.style.display = "none";
    ui.saveBtn.style.display = "inline-block";
    ui.downloadBtn.style.display = "inline-block";
  } catch (err) {
    console.error("Bootstrap failed:", err);
    ui.container.textContent = `Failed to load file: ${err.message}`;

    // On error, clear the file ID from state and storage
    state.fileId = null;
    localStorage.removeItem(PENDING_FILE_KEY);
  }
}

bootstrapEditor(state, ui);
