import { oc } from "@orpc/contract";

import { authSpec, aclMeta } from "~/common/auth/auth.contract";
import { ListLabelsOutputSchema } from "~/common/database/utils/labels.models";
import { orpcErrors } from "~/common/exceptions/exceptions.contract";

import {
  CreateRocketInputSchema,
  CreateRocketModelInputSchema,
  RocketDeleteOutputSchema,
  GetRocketSchema,
  RocketByIdInputSchema,
  RocketListLabelsInputSchema,
  RocketModelByIdInputSchema,
  RocketModelPaginateInputSchema,
  RocketModelPaginateOutputSchema,
  RocketModelSchema,
  RocketPaginateInputSchema,
  RocketPaginateOutputSchema,
  RocketSchema,
  UpdateRocketInputSchema,
  UpdateRocketModelInputSchema,
} from "./rockets.models";

export const rocketsContract = {
  paginateRockets: oc
    .route({ method: "GET", path: "/rockets", spec: authSpec })
    .input(RocketPaginateInputSchema)
    .output(RocketPaginateOutputSchema)
    .meta(aclMeta([["media:read"]])),

  getRocket: oc
    .route({ method: "GET", path: "/rockets/{rocketId}", spec: authSpec })
    .input(RocketByIdInputSchema)
    .output(GetRocketSchema.nullable())
    .meta(aclMeta([["media:read"]])),

  createRocket: oc
    .route({ method: "POST", path: "/rockets", spec: authSpec })
    .input(CreateRocketInputSchema)
    .output(RocketSchema)
    .errors({ BAD_REQUEST: orpcErrors.BAD_REQUEST })
    .meta(aclMeta([["media:write"]])),

  updateRocket: oc
    .route({ method: "PATCH", path: "/rockets/{rocketId}", spec: authSpec })
    .input(UpdateRocketInputSchema)
    .output(RocketSchema)
    .errors({ BAD_REQUEST: orpcErrors.BAD_REQUEST, NOT_FOUND: orpcErrors.NOT_FOUND })
    .meta(aclMeta([["media:write"]])),

  deleteRocket: oc
    .route({ method: "DELETE", path: "/rockets/{rocketId}", spec: authSpec })
    .input(RocketByIdInputSchema)
    .output(RocketDeleteOutputSchema)
    .meta(aclMeta([["media:write"]])),

  listRocketLabels: oc
    .route({ method: "GET", path: "/rockets/labels", spec: authSpec })
    .input(RocketListLabelsInputSchema)
    .output(ListLabelsOutputSchema)
    .meta(aclMeta([["media:read"]])),

  paginateRocketModels: oc
    .route({ method: "GET", path: "/rocket-models", spec: authSpec })
    .input(RocketModelPaginateInputSchema)
    .output(RocketModelPaginateOutputSchema)
    .meta(aclMeta([["media:read"]])),

  createRocketModel: oc
    .route({ method: "POST", path: "/rocket-models", spec: authSpec })
    .input(CreateRocketModelInputSchema)
    .output(RocketModelSchema)
    .meta(aclMeta([["media:write"]])),

  updateRocketModel: oc
    .route({ method: "PATCH", path: "/rocket-models/{modelId}", spec: authSpec })
    .input(UpdateRocketModelInputSchema)
    .output(RocketModelSchema)
    .errors({ NOT_FOUND: orpcErrors.NOT_FOUND })
    .meta(aclMeta([["media:write"]])),

  deleteRocketModel: oc
    .route({ method: "DELETE", path: "/rocket-models/{modelId}", spec: authSpec })
    .input(RocketModelByIdInputSchema)
    .output(RocketDeleteOutputSchema)
    .errors({ NOT_FOUND: orpcErrors.NOT_FOUND, BAD_REQUEST: orpcErrors.BAD_REQUEST })
    .meta(aclMeta([["media:write"]])),
};
