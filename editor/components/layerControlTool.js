import { state } from "../script";

function isPageBackground(obj, canvas) {
  if (!obj || !canvas) return false;
  const objW = (obj.width || 0) * (obj.scaleX || 1);
  const objH = (obj.height || 0) * (obj.scaleY || 1);
  const canvasW = canvas.getWidth ? canvas.getWidth() : canvas.width;
  const canvasH = canvas.getHeight ? canvas.getHeight() : canvas.height;
  // tolerance for rounding differences
  return Math.abs(objW - canvasW) < 2 && Math.abs(objH - canvasH) < 2;
}

function layerAction(direction) {
  const canvas = state.canvases[state.currentPage - 1];
  const btnId = direction === "up" ? "btn-layer-up" : "btn-layer-down";
  const btn = document.getElementById(btnId);
  if (!canvas) return;

  // helper to apply op to an object (skip background etc)
  const applyTo = (obj) => {
    if (!obj) return false;
    if (isPageBackground(obj, canvas)) return false;
    if (direction === "up") {
      // bringForward may be a no-op at top; that's fine
      obj.bringForward();
    } else {
      obj.sendBackwards();
    }
    canvas.requestRenderAll();
    return true;
  };

  // If there's an active object, act immediately (no selection change)
  const active = canvas.getActiveObject?.();
  if (active) {
    applyTo(active);
    // discard selection to avoid bounding box lingering
    try {
      canvas.discardActiveObject();
    } catch (_) {}
    canvas.requestRenderAll();
    // ensure toolbar button is not left active
    if (btn) btn.classList.remove("active");
    return;
  }

  // Otherwise enter one-shot click mode
  if (btn) btn.classList.add("active");

  // preserve previous selection state then disable selection to avoid selecting on click
  const prevSelection = canvas.selection;
  canvas.selection = false;

  // make cursor obvious
  const prevCursor = canvas.defaultCursor;
  canvas.defaultCursor = "crosshair";

  const handler = (opt) => {
    // opt.e is the native event
    const target = canvas.findTarget(opt.e, true); // skipGroup = true
    const success = applyTo(target);
    // cleanup (always)
    if (btn) btn.classList.remove("active");
    canvas.off("mouse:down", handler);
    canvas.selection = prevSelection;
    canvas.defaultCursor = prevCursor || "default";
    // ensure there's no selection
    try {
      canvas.discardActiveObject();
    } catch (_) {}
    canvas.requestRenderAll();
    // If click landed on nothing and you want to treat that as "cancel", this already does.
  };

  // attach one-time handler
  canvas.on("mouse:down", handler);
}

export function layerUpTool() {
  layerAction("up");
}
export function layerDownTool() {
  layerAction("down");
}

function sendToFront(obj) {
  obj.bringToFront();
  obj.canvas.requestRenderAll();
}

function sendToBack(obj) {
  obj.sendToBack();
  obj.canvas.requestRenderAll();
}
