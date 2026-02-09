// Clears container content
export function clearContainer(ui) {
  if (!ui?.container) throw new Error("UI container is not defined");
  ui.container.innerHTML = "";
}
