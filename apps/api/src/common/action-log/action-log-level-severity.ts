import pino from "pino";

import type { ActionLogLevel } from "./action-log.models";

/** Numeric weight from the process logger's Pino instance (`pino.levels.values`). */
export function actionLogLevelSeverity(level: ActionLogLevel): number {
  return pino.levels.values[level];
}

/** Same threshold rule as Pino: persist when the event is at least as severe as `minLevel`. */
export function actionLogLevelMeetsMinimum(
  eventLevel: ActionLogLevel,
  minLevel: ActionLogLevel
): boolean {
  return pino.levels.values[eventLevel] >= pino.levels.values[minLevel];
}
