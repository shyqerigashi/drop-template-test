import { implement } from "@orpc/server";

import { healthContract } from "./health.contract";
import { health } from "./health.service";

export const healthRouter = {
  health: implement(healthContract.health).handler(health),
};
