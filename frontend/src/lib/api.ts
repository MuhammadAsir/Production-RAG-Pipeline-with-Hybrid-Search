import { API_URL } from "@/lib/config";

/** Mirrors backend/app/models/health.py. */
export interface HealthStatus {
  status: "ok";
  service: string;
  version: string;
}

export async function getHealth(): Promise<HealthStatus> {
  const response = await fetch(`${API_URL}/api/health`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return response.json();
}
