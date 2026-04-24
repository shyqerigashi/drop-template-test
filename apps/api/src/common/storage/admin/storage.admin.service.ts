import type { StorageService } from "../storage.service";

import { type ListStatusesOutput } from "./storage.admin.models";

export class StorageAdminService {
  constructor(private readonly storageService: StorageService) {}

  async listStatuses(): Promise<ListStatusesOutput> {
    const rows = await this.storageService.listProviders({ status: true });
    return {
      providers: rows.map((p) => ({ label: p.label, slug: p.value, status: p.status! })),
    };
  }
}
