// Renders and returns a modal loader overlay
export function renderStatusOverlay(ui) {
  if (!ui?.container) throw new Error("UI container is not defined");

  const modalWrapper = document.createElement("div");
  modalWrapper.style.cssText =
    "position:absolute;inset:0;background:rgba(255,255,255,1);display:flex;align-items:center;justify-content:center;z-index:999;";

  const loader = document.createElement("div");
  loader.style.cssText =
    "display:flex;gap:10px;align-items:center;justify-content:center;";

  for (let i = 0; i < 3; i++) {
    const dot = document.createElement("div");
    dot.style.cssText = `
      width:15px;
      height:15px;
      background:#333;
      border-radius:50%;
      animation: bounce 1.4s infinite ease-in-out;
      animation-delay:${i * 0.2}s;
    `;
    loader.appendChild(dot);
  }

  modalWrapper.appendChild(loader);
  ui.container.appendChild(modalWrapper);

  if (!document.getElementById("dots-bounce-style")) {
    const style = document.createElement("style");
    style.id = "dots-bounce-style";
    style.textContent = `
      @keyframes bounce {
        0%, 80%, 100% { transform: scale(0); }
        40% { transform: scale(1); }
      }
    `;
    document.head.appendChild(style);
  }

  return modalWrapper;
}
