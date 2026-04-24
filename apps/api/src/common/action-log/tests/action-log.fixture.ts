import { defineFixture } from "~/common/database/fixture";
import { uuid62 } from "~/common/utils/uuid";

import { actionLogsTable } from "../persistors/action-log.drizzle";

export const actionLogFixture = defineFixture<{}, typeof actionLogsTable>(
  actionLogsTable,
  (input, { resolveEntry }) => {
    resolveEntry({
      ...input,
      id: input.id ?? uuid62(),
      level: input.level ?? "info",
      payload: input.payload ?? { test: true },
      source: input.source ?? "test.fixture",
      summary: input.summary ?? "Fixture action log",
    });
    return {};
  }
);
