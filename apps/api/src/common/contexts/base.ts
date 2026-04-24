import { type LoggerContext } from "@orpc/experimental-pino";
import { os } from "@orpc/server";
import { type RequestHeadersPluginContext } from "@orpc/server/plugins";

export interface AuthContext {
  session?: { userId: string; email?: string; userType?: string };
  acl?: [string, Record<string, string>?][];
}

export type ORPCContext = RequestHeadersPluginContext & LoggerContext & AuthContext;

export const base = os.$context<ORPCContext>();
