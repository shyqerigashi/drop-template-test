import { type HealthOutput } from "./health.models";

export async function health(): Promise<HealthOutput> {
  return {
    status: "ok",
    timestamp: new Date().toISOString(),
  };
}
