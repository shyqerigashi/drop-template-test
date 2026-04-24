import type { WithAuth } from "~/common/auth/auth.interfaces";

import { storageAdminContract } from "./storage.admin.contract";
import { type StorageAdminService } from "./storage.admin.service";

export function storageAdminRouter(service: StorageAdminService, withAuth: WithAuth) {
  return {
    listStatuses: withAuth(storageAdminContract.listStatuses).handler(() => service.listStatuses()),
  };
}
