// saveTool.js
import { state } from "../script";

export default async function saveTool() {
  if (!state.canvases?.length) {
    alert("No document to save.");
    return;
  }

  try {
    // Build save payload: match backend edits structure
    const edits = { canvases: state.canvases.map((canvas) => canvas.toJSON()) };

    // --- MODIFICATION START ---
    // 1. Get JWT token from localStorage (it might be null)
    const token = localStorage.getItem("pdf-editor:access_token");
    
    // REMOVE: if (!token) throw new Error("User not authenticated. Please log in.");
    
    const fileId = state.fileId;
    if (!fileId) {
      throw new Error("Cannot save: No file ID loaded.");
    }
    
    // 2. Build headers conditionally
    const headers = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    // --- MODIFICATION END ---
    
    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/files/${fileId}`,
      {
        method: "PUT",
        headers: headers, // Use conditional headers
        body: JSON.stringify({ edits }),
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Save failed (${res.status}): ${text || "Server error"}`);
    }

    const data = await res.json();
    console.log("Save successful:", data);
    alert("Changes Saved")

    // Do not alert on successful save if this is triggered by downloadTool
    // alert("Document saved for later."); 
    return data;
  } catch (err) {
    console.error("SaveTool error:", err);
    // Only alert if this function was called directly by the user
    if (!window._savingForDownload) { // Use a temporary flag to suppress alert
      alert("Failed to save: " + err.message);
    }
    throw err;
  }
}
