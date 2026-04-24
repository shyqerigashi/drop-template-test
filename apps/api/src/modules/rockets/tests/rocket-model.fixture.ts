import { defineFixture } from "~/common/database/fixture";
import { uuid62 } from "~/common/utils/uuid";

import { rocketModelsTable } from "../persistors/rockets.drizzle";

export const rocketModelFixture = defineFixture<
  {
    _unused?: never;
  },
  typeof rocketModelsTable
>(rocketModelsTable, (input, { resolveEntry }) => {
  const id = input.id ?? uuid62();
  resolveEntry({
    ...input,
    id,
    name: input.name ?? "Example rocket model",
    company: input.company ?? "Example company",
  });
  return {};
});
