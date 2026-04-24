import { InternalServerError, type DomainErrorOptions } from "~/common/exceptions";

/** Misconfigured storage backend at startup (e.g. missing root path, bucket, or region). */
export class StorageProviderException extends InternalServerError {
  override readonly name = "StorageProviderException";
  constructor(message: string, options?: DomainErrorOptions) {
    super({ message, ...options });
  }
}
