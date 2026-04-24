import { createPaginatedResponse } from "~/common/database/utils/pagination";
import { BadRequestError, NotFoundError } from "~/common/exceptions";
import { uuid62 } from "~/common/utils/uuid";

import { type RocketsRepository } from "./persistors/rockets.repository";
import {
  type CreateRocketInput,
  type CreateRocketModelInput,
  type GetRocket,
  type RocketByIdInput,
  type RocketListLabelsInput,
  type RocketModelByIdInput,
  type RocketModelPaginateInput,
  type RocketPaginateInput,
  type UpdateRocketInput,
  type UpdateRocketModelInput,
} from "./rockets.models";

export class RocketsService {
  constructor(private readonly repo: RocketsRepository) {}

  async paginateRockets(input: RocketPaginateInput) {
    const { items, totalItems } = await this.repo.paginateRockets(input);
    return createPaginatedResponse(items, totalItems, input);
  }

  async getRocket(input: RocketByIdInput): Promise<GetRocket | null> {
    const rocket = await this.repo.findRocketById(input.rocketId);
    if (!rocket) {
      return null;
    }
    const gallery = await this.repo.findRocketGallery(input.rocketId, rocket.image?.mediaId);
    return { ...rocket, gallery };
  }

  async createRocket(input: CreateRocketInput, actor: { actorStaffId: string }) {
    await this.assertModelExists(input.modelId);
    const actorType = input.actorType?.trim() || "staff";
    const actorId = input.actorId?.trim() || actor.actorStaffId;
    if (actorType === "staff") {
      await this.assertStaffExists(actorId);
    }
    if (input.imageMediaId?.trim()) {
      await this.assertMediaLinkedToRocket(input.imageMediaId.trim(), undefined);
    }

    const rocketId = uuid62();
    await this.repo.insertRocket({
      id: rocketId,
      name: input.name.trim(),
      modelId: input.modelId.trim(),
      actorType,
      actorId,
      imageMediaId: input.imageMediaId?.trim() || undefined,
    });
    const created = await this.repo.findRocketById(rocketId);
    if (!created) {
      throw new NotFoundError({ id: rocketId, resource: "rocket" });
    }
    return created;
  }

  async updateRocket(input: UpdateRocketInput) {
    if (input.modelId?.trim()) {
      await this.assertModelExists(input.modelId.trim());
    }
    if (input.actorType?.trim() === "staff" && input.actorId?.trim()) {
      await this.assertStaffExists(input.actorId.trim());
    }
    if (input.imageMediaId?.trim()) {
      await this.assertMediaLinkedToRocket(input.imageMediaId.trim(), input.rocketId);
    }

    const ok = await this.repo.updateRocket(input.rocketId, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.modelId !== undefined ? { modelId: input.modelId.trim() } : {}),
      ...(input.actorType !== undefined ? { actorType: input.actorType.trim() || undefined } : {}),
      ...(input.actorId !== undefined ? { actorId: input.actorId.trim() || undefined } : {}),
      ...(input.imageMediaId !== undefined
        ? { imageMediaId: input.imageMediaId.trim() || null }
        : {}),
    });
    if (!ok) {
      throw new NotFoundError({ id: input.rocketId, resource: "rocket" });
    }
    const updated = await this.repo.findRocketById(input.rocketId);
    if (!updated) {
      throw new NotFoundError({ id: input.rocketId, resource: "rocket" });
    }
    return updated;
  }

  async deleteRocket(input: RocketByIdInput) {
    const deleted = await this.repo.deleteRocket(input.rocketId);
    if (!deleted) {
      throw new NotFoundError({ id: input.rocketId, resource: "rocket" });
    }
    return { deleted: true as const };
  }

  async listRocketLabels(input: RocketListLabelsInput) {
    return this.repo.listRocketLabels({
      field: input.field,
      q: input.q?.trim() || undefined,
      limit: input.limit ?? 50,
    });
  }

  async paginateRocketModels(input: RocketModelPaginateInput) {
    const { items, totalItems } = await this.repo.paginateRocketModels(input);
    return createPaginatedResponse(items, totalItems, input);
  }

  async createRocketModel(input: CreateRocketModelInput) {
    const modelId = uuid62();
    await this.repo.insertRocketModel({
      id: modelId,
      name: input.name.trim(),
      company: input.company.trim(),
    });
    const created = await this.repo.findRocketModelById(modelId);
    if (!created) {
      throw new NotFoundError({ id: modelId, resource: "rocketModel" });
    }
    return created;
  }

  async updateRocketModel(input: UpdateRocketModelInput) {
    const ok = await this.repo.updateRocketModel(input.modelId, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.company !== undefined ? { company: input.company.trim() } : {}),
    });
    if (!ok) {
      throw new NotFoundError({ id: input.modelId, resource: "rocketModel" });
    }
    const updated = await this.repo.findRocketModelById(input.modelId);
    if (!updated) {
      throw new NotFoundError({ id: input.modelId, resource: "rocketModel" });
    }
    return updated;
  }

  async deleteRocketModel(input: RocketModelByIdInput) {
    const deleted = await this.repo.deleteRocketModel(input.modelId);
    if (!deleted) {
      throw new BadRequestError("Rocket model is in use or does not exist");
    }
    return { deleted: true as const };
  }

  private async assertModelExists(modelId: string): Promise<void> {
    const exists = await this.repo.rocketModelExists(modelId);
    if (!exists) {
      throw new BadRequestError("Model does not exist");
    }
  }

  private async assertStaffExists(staffId: string): Promise<void> {
    const exists = await this.repo.staffExists(staffId);
    if (!exists) {
      throw new BadRequestError("Director does not exist");
    }
  }

  private async assertMediaLinkedToRocket(mediaId: string, rocketId?: string): Promise<void> {
    const mediaRows = await this.repo.mediaByIds([mediaId]);
    const media = mediaRows[0];
    if (!media) {
      throw new BadRequestError("Image media does not exist");
    }
    if (!rocketId && media.resourceId) {
      throw new BadRequestError("Image media already belongs to another resource");
    }
    if (rocketId && media.resourceId && media.resourceId !== rocketId) {
      throw new BadRequestError("Image media belongs to another resource");
    }
  }
}
