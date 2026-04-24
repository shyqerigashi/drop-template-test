import { ORPCError } from "@orpc/contract";

import type { ResourceNotFoundData } from "./exceptions.models";

export type DomainErrorOptions = ErrorOptions & { message?: string };

export class NotFoundError extends ORPCError<"NOT_FOUND", ResourceNotFoundData> {
  constructor(data: ResourceNotFoundData, options?: DomainErrorOptions) {
    super("NOT_FOUND", {
      defined: true,
      message: `${data.resource} not found`,
      data,
      ...options,
    });
  }
}

export class BadRequestError extends ORPCError<"BAD_REQUEST", undefined> {
  constructor(message: string, options?: DomainErrorOptions) {
    super("BAD_REQUEST", {
      defined: true,
      message,
      ...options,
    });
  }
}

export class ConflictError extends ORPCError<"CONFLICT", undefined> {
  constructor(message: string, options?: DomainErrorOptions) {
    super("CONFLICT", {
      defined: true,
      message,
      ...options,
    });
  }
}

export class ForbiddenError extends ORPCError<"FORBIDDEN", undefined> {
  constructor(message: string, options?: DomainErrorOptions) {
    super("FORBIDDEN", {
      defined: true,
      message,
      ...options,
    });
  }
}

export class UnauthorizedError extends ORPCError<"UNAUTHORIZED", undefined> {
  constructor(options?: DomainErrorOptions) {
    super("UNAUTHORIZED", {
      defined: true,
      message: "Unauthorized",
      ...options,
    });
  }
}

export class InternalServerError extends ORPCError<"INTERNAL_SERVER_ERROR", undefined> {
  constructor(options?: DomainErrorOptions) {
    super("INTERNAL_SERVER_ERROR", {
      defined: true,
      message: "Internal Server Error",
      ...options,
    });
  }
}
