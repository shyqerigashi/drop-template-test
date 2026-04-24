import type { WithAuth } from "~/common/auth/auth.interfaces";
import { UnauthorizedError } from "~/common/exceptions";

import { rocketsContract } from "../rockets.contract";
import { type RocketsService } from "../rockets.service";

export function rocketsAdminRouter(service: RocketsService, withAuth: WithAuth) {
  return {
    paginateRockets: withAuth(rocketsContract.paginateRockets).handler(({ input }) =>
      service.paginateRockets(input)
    ),
    getRocket: withAuth(rocketsContract.getRocket).handler(({ input }) => service.getRocket(input)),
    createRocket: withAuth(rocketsContract.createRocket).handler(({ context, input }) => {
      const actorStaffId = context.session?.userId;
      if (!actorStaffId) {
        throw new UnauthorizedError({ message: "Authentication required" });
      }
      return service.createRocket(input, { actorStaffId });
    }),
    updateRocket: withAuth(rocketsContract.updateRocket).handler(({ input }) =>
      service.updateRocket(input)
    ),
    deleteRocket: withAuth(rocketsContract.deleteRocket).handler(({ input }) =>
      service.deleteRocket(input)
    ),
    listRocketLabels: withAuth(rocketsContract.listRocketLabels).handler(({ input }) =>
      service.listRocketLabels(input)
    ),
    paginateRocketModels: withAuth(rocketsContract.paginateRocketModels).handler(({ input }) =>
      service.paginateRocketModels(input)
    ),
    createRocketModel: withAuth(rocketsContract.createRocketModel).handler(({ input }) =>
      service.createRocketModel(input)
    ),
    updateRocketModel: withAuth(rocketsContract.updateRocketModel).handler(({ input }) =>
      service.updateRocketModel(input)
    ),
    deleteRocketModel: withAuth(rocketsContract.deleteRocketModel).handler(({ input }) =>
      service.deleteRocketModel(input)
    ),
  };
}
