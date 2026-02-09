import { clearContainer } from "./clearContainerUtil";
import { renderStatusOverlay } from "./renderStatusOverlayUtil";
import { handleToolsToggle } from "./handleToolsToggleUtil";

// Define the constants used for tracking
const TOKEN_KEY = "pdf-editor:access_token";
const PENDING_FILE_KEY = "pdf-editor:pending_file_id";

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

    // --- CHANGE 1: Token is now OPTIONAL ---
    const token = localStorage.getItem(TOKEN_KEY);
    // REMOVE: if (!token) throw new Error("User not authenticated. Please log in.");

    // --- CHANGE 2: Build headers conditionally ---
    const headers = {};
    if (token) {
      // Only attach the token if it exists (for authenticated users)
      headers["Authorization"] = `Bearer ${token}`; 
    }
    // -------------------------------------------

    const res = await fetch(`http://localhost:8000/api/files/upload`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
      headers: headers, // Use the conditional headers object
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Upload failed (${res.status}): ${text || "Server error"}`
      );
    }
    
    const json = await res.json();
    // Your backend sends the data structure: { status: 201, message: "...", data: { file_id: "..." } }
    // Based on your previous backend snippet: `json.data.file_id` is the correct path.
    const fileId = json.payload?.file_id ?? null;

    if (fileId) {
      // --- CHANGE 3: Track the file for both Logged-in and Guest users ---
      // This ensures that if a guest uploads, the editor page knows which file to load.
      localStorage.setItem(PENDING_FILE_KEY, fileId); 
      
      // Navigate to the editor page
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