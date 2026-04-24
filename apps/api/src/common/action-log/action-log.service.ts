import { type ListLabelsOutput } from "~/common/database/utils/labels.models";
import { createPaginatedResponse } from "~/common/database/utils/pagination";
import { logger as baseLogger } from "~/common/logger/plugin";

import {
  type ActionLogDetail,
  type ActionLogListInput,
  type ActionLogListOutput,
  type ActionLogListLabelsInput,
  type GetActionLogInput,
  type ActionLogLevel,
} from "./action-log.models";
import type { ActionLogRepository } from "./persistors/action-log.repository";

const logger = baseLogger.child({ module: "action-log" });

export interface ActionLogRecordInput {
  actorId?: string;
  actorType?: string;
  level: ActionLogLevel;
  payload: Record<string, unknown>;
  source: string;
  summary: string;
  /** When `true`, rethrow insert failures. Default `false` (best-effort). */
  throws?: boolean;
}

export class ActionLogService {
  constructor(private readonly repository: ActionLogRepository) {}

  /**
   * Insert an action log row. By default (`throws: false`) insert failures are swallowed
   * so callers (e.g. email send) are not affected.
   */
  async record(input: ActionLogRecordInput): Promise<void> {
    const { throws = false, ...data } = input;
    try {
      await this.repository.insert({
        actorId: data.actorId,
        actorType: data.actorType,
        level: data.level,
        payload: data.payload,
        source: data.source,
        summary: data.summary,
      });
    } catch (error) {
      if (throws) {
        throw error;
      } else {
        logger.error(error);
      }
    }
  }

  async listLabels(input: ActionLogListLabelsInput): Promise<ListLabelsOutput> {
    const limit = input.limit ?? 50;
    const items = await this.repository.listLabels({
      field: input.field,
      limit,
      q: input.q,
    });
    return { items };
  }

  async listActionLogs(input: ActionLogListInput): Promise<ActionLogListOutput> {
    const { items, totalItems } = await this.repository.paginate(input);
    return createPaginatedResponse(items, totalItems, input);
  }

  async getActionLog(input: GetActionLogInput): Promise<ActionLogDetail | null> {
    return this.repository.findById(input.logId);
  }
}
