import { oc } from "@orpc/contract";

import { HealthOutputSchema } from "./health.models";

export const healthContract = {
  health: oc.route({ method: "GET", path: "/health" }).output(HealthOutputSchema),
};
