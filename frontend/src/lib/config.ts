// Only NEXT_PUBLIC_* values reach the browser. Never put a secret in one.
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");
