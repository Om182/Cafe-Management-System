const DEFAULT_DEV_API_URL = "http://localhost:5000";
const DEFAULT_PROD_API_URL = "https://cafe-management-system-1-5s4v.onrender.com";

const configuredUrl = import.meta.env.VITE_API_URL?.trim();
const rawBaseUrl =
  configuredUrl ||
  (import.meta.env.DEV ? DEFAULT_DEV_API_URL : DEFAULT_PROD_API_URL);

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export function apiUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}
