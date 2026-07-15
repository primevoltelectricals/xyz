import axios from "axios";

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";

if (!BACKEND_URL && typeof window !== "undefined") {
  // Doesn't crash the app — pages that don't call the API will still work —
  // but every API call will fail until REACT_APP_BACKEND_URL is set at build time.
  console.warn(
    "[PrimeVolt] REACT_APP_BACKEND_URL is not set. API requests will fail. " +
      "Set it in your hosting provider's environment variables and redeploy."
  );
}

export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });
