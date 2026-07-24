import { ApiClient } from "@teacher-assistant/shared";

// Points at the local backend during development. Swap for an env var
// (e.g. import.meta.env.VITE_API_BASE_URL) when you add packaging/config.
export const api = new ApiClient({ baseUrl: "http://localhost:4000" });
