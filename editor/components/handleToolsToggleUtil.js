export function handleToolsToggle(ui, enabled) {
  ui.toolButtons.forEach((btn) => {
    if (btn.id !== "btn-save") {
      btn.disabled = !enabled;
      btn.classList.toggle("opacity-50", !enabled);
      btn.classList.toggle("pointer-events-none", !enabled);
    }
  });
  ui.saveBtn.disabled = !enabled;
  ui.saveBtn.classList.toggle("opacity-50", !enabled);
  ui.saveBtn.classList.toggle("pointer-events-none", !enabled);
  ui.downloadBtn.disabled = !enabled;
  ui.downloadBtn.classList.toggle("opacity-50", !enabled);
  ui.downloadBtn.classList.toggle("pointer-events-none", !enabled);
}
