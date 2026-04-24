import {
  ACTION_LOG_LEVEL_VALUES,
  type ActionLogLevel,
} from "~/common/action-log/action-log.models";

function levelLabel(value: ActionLogLevel): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export const actionLogLevelFilterOptions: { label: string; value: ActionLogLevel }[] =
  ACTION_LOG_LEVEL_VALUES.map((value) => ({
    label: levelLabel(value),
    value,
  }));
