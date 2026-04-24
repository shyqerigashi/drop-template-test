import { defineFixture, type FixtureLike } from "~/common/database/fixture";
import { uuid62 } from "~/common/utils/uuid";

import { rocketsTable } from "../persistors/rockets.drizzle";

import { rocketModelFixture } from "./rocket-model.fixture";

export const rocketFixture = defineFixture<
  {
    model?: FixtureLike<typeof rocketModelFixture>;
  },
  typeof rocketsTable
>(rocketsTable, (input, { resolveEntry, resolveFixture }) => {
  const { model, ...fields } = input;
  const modelFixture = fields.modelId
    ? undefined
    : resolveFixture(rocketModelFixture, model, {
        company: "Example company",
        name: "Example rocket model",
      });

  if (!fields.modelId && !modelFixture) {
    throw new Error("Model is required");
  }
  const resolvedModelId = fields.modelId ?? modelFixture!.id;

  resolveEntry({
    ...fields,
    id: fields.id ?? uuid62(),
    name: fields.name ?? "Example rocket",
    modelId: resolvedModelId,
    actorType: fields.actorType ?? "staff",
    actorId: fields.actorId ?? uuid62(),
  });

  return {
    model: modelFixture,
  };
});
