import { state } from "../script";

export default function fitTool() {
  state.canvases.forEach((canvas) => {
    canvas.setZoom(1);
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.requestRenderAll();
  });
}
