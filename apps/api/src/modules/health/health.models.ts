import { z } from "zod";

export const HealthOutputSchema = z.object({
  status: z.literal("ok"),
  timestamp: z.string(),
});

export type HealthOutput = z.infer<typeof HealthOutputSchema>;
