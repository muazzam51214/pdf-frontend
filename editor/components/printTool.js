import { state } from "../script";

export default function printTool() {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const doc = printWindow.document;
  doc.write("<html><head><title>Print</title>");
  doc.write(`
    <style>
      @media print {
        img { display: block; width: 100%; page-break-after: always; }
      }
    </style>
  `);
  doc.write("</head><body>");

  let loaded = 0;
  state.canvases.forEach((fabricCanvas, i) => {
    const wrapper = fabricCanvas.wrapperEl.parentNode;
    const pdfCanvas = wrapper.querySelector("canvas");

    const merged = document.createElement("canvas");
    merged.width = pdfCanvas.width;
    merged.height = pdfCanvas.height;
    const ctx = merged.getContext("2d");

    ctx.drawImage(pdfCanvas, 0, 0);

    const overlayImg = new Image();
    overlayImg.src = fabricCanvas.toDataURL("png");
    overlayImg.onload = () => {
      ctx.drawImage(overlayImg, 0, 0);

      const img = new Image();
      img.src = merged.toDataURL("image/png");
      doc.body.appendChild(img);

      loaded++;
      if (loaded === state.canvases.length) {
        doc.write("</body></html>");
        doc.close();
        printWindow.focus();
        printWindow.print();
      }
    };
  });
}
