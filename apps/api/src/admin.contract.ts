/**
 * Contract export - schemas and procedure definitions only.
 * No implementation. Use for client types, validation reuse, docs.
 */

import { actionLogsAdminContract } from "~/common/action-log/action-log.contract";
import { emailsAdminContract } from "~/common/email/admin/emails.admin.contract";
import { storageAdminContract } from "~/common/storage/admin/storage.admin.contract";
import { mediaAdminContract } from "~/common/storage/media/admin/media.admin.contract";
import { healthContract } from "~/modules/health/health.contract";
import { rocketsContract } from "~/modules/rockets/rockets.contract";
import { staffContract } from "~/modules/staff/staff.contract";

export const adminContractRouter = {
  actionLogs: actionLogsAdminContract,
  health: healthContract,
  staff: staffContract,
  emails: emailsAdminContract,
  media: mediaAdminContract,
  rockets: rocketsContract,
  storage: storageAdminContract,
};
