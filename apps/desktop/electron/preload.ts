import { contextBridge } from "electron";

// Expose a minimal, safe API surface to the renderer here as needed,
// e.g. native file dialogs for uploading notebook sources.
contextBridge.exposeInMainWorld("teacherAssistant", {
  platform: process.platform,
});
