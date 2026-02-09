import { clearContainer } from "./clearContainerUtil";
import { renderStatusOverlay } from "./renderStatusOverlayUtil";
import { handleToolsToggle } from "./handleToolsToggleUtil";

export async function fileUpload(e, state, ui) {
  const file = e.target.files?.[0];
  if (!file) return;

  if (
    file.type !== "application/pdf" &&
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    clearContainer(ui);
    renderStatusOverlay(ui);
    return;
  }

  e.target.value = ""; // allow re-uploading same file
  state.uploading = true;

  clearContainer(ui);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 600000); // 600s timeout

  try {
    const formData = new FormData();
    formData.append("payload", file);

    // Get JWT token from localStorage
    const token = localStorage.getItem("pdf-editor:access_token");
    if (!token) throw new Error("User not authenticated. Please log in.");

    const res = await fetch(`http://localhost:8000/api/files/upload`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`, // attach token
      },
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Upload failed (${res.status}): ${text || "Server error"}`
      );
    }
    const json = await res.json();
    const fileId = json.payload?.file_id ?? null;

    if (fileId) {
      sessionStorage.setItem("pdf-editor:lastDocId", fileId);
      window.location.href = `/editor/index.html?fileId=${fileId}`;
    } else {
      throw new Error("Missing fileId in response");
    }
  } catch (err) {
    console.error(err);
    clearContainer(ui);
    const errorOverlay = renderStatusOverlay(ui);
    errorOverlay.textContent = `Upload failed: ${err.message}`;
    ui.fileInput.value = "";
  } finally {
    clearTimeout(timeoutId);
    state.uploading = false;
    handleToolsToggle(ui, true);
  }
}
