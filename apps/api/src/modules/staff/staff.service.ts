import { ORPCError } from "@orpc/contract";
import { APIError } from "better-auth";

import type { AclPermissionString } from "~/common/auth/auth.interfaces";
import { getConfig } from "~/common/config";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
} from "~/common/exceptions";
import { HttpConfigSchema } from "~/common/http/http.config";
import { uuid62 } from "~/common/utils/uuid";

import { computeStaffAcl } from "./auth/staff-acl";
import type { StaffBetterAuth } from "./auth/staff-better-auth";
import { type StaffRepository } from "./persistors/staff.repository";
import {
  type CreateStaffInput,
  type StaffListInput,
  type StaffListLabelsInput,
  type StaffListLabelsOutput,
  type StaffListOutput,
  type DeleteStaffOutput,
  type GetStaffInput,
  type UpdateStaffInput,
} from "./staff.models";

export class StaffService {
  constructor(
    private readonly staffRepository: StaffRepository,
    private readonly staffAuth: StaffBetterAuth,
    private readonly httpConfig = getConfig(HttpConfigSchema)
  ) {}

  async createStaff(input: CreateStaffInput) {
    const normalizedEmail = input.email.toLowerCase();
    const existing = await this.staffRepository.findIdAndRolesByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError("A staff member with this email already exists.");
    }

    const id = uuid62();
    try {
      await this.staffRepository.insertStaff({
        email: normalizedEmail,
        id,
        name: input.name.trim(),
        roles: input.roles,
      });

      await this.sendInviteMagicLink(normalizedEmail, input.name.trim());
    } catch (error) {
      await this.staffRepository.deleteStaffById(id).catch(() => {});
      if (error instanceof ORPCError) {
        throw error;
      }
      if (error instanceof APIError) {
        throw new BadRequestError(error.message, { cause: error });
      }
      throw error;
    }

    const row = await this.staffRepository.findById(id, input.populate ?? []);
    if (!row) {
      throw new InternalServerError({
        message: "Staff was created but could not be loaded.",
      });
    }
    return row;
  }

  async sendInviteMagicLink(email: string, name: string) {
    const { origin, pathname } = new URL(this.httpConfig.http.adminUrl);

    await this.staffAuth.api.signInMagicLink({
      body: {
        callbackURL: pathname.replace(/\/$/, ""),
        email,
        name,
      },
      headers: new Headers({ origin }),
    });
  }

  async deleteStaff(staffId: string, actorStaffId: string): Promise<DeleteStaffOutput> {
    if (staffId === actorStaffId) {
      throw new ForbiddenError("You cannot delete your own staff account.");
    }
    const deleted = await this.staffRepository.deleteStaffById(staffId);
    if (!deleted) {
      throw new NotFoundError({ id: staffId, resource: "staff" }, { message: "Staff not found" });
    }
    return { deleted: true };
  }

  async getStaff(input: GetStaffInput) {
    const row = await this.staffRepository.findById(input.staffId, input.populate ?? []);
    if (!row) {
      throw new NotFoundError(
        { id: input.staffId, resource: "staff" },
        { message: "Staff not found" }
      );
    }
    return row;
  }

  async listStaffLabels(input: StaffListLabelsInput): Promise<StaffListLabelsOutput> {
    const items = await this.staffRepository.listFilterLabels(input);
    return { items };
  }

  async paginateStaff(input: StaffListInput): Promise<StaffListOutput> {
    return this.staffRepository.paginateStaff(input);
  }

  async updateStaff(input: UpdateStaffInput) {
    const row = await this.staffRepository.updateStaff(
      input.staffId,
      input.roles !== undefined ? { roles: input.roles } : {},
      input.populate ?? []
    );
    if (!row) {
      throw new NotFoundError(
        { id: input.staffId, resource: "staff" },
        { message: "Staff not found" }
      );
    }
    return row;
  }

  async getAcl(staffId: string): Promise<AclPermissionString[]> {
    const row = await this.staffRepository.findById(staffId, []);
    return computeStaffAcl({ staffId, roles: row?.roles ?? [] });
  }
}
