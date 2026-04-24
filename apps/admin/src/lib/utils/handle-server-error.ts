import { toast } from "sonner";

import { getMessageFromError } from "./api-error-payload";
import { isAbortError } from "./is-abort-error";

export { getMessageFromError } from "./api-error-payload";

export function handleServerError(error: unknown) {
  if (isAbortError(error)) {
    return;
  }
  // oxlint-disable-next-line no-console
  console.log(error);

  let errMsg = "Something went wrong!";

  if (error && typeof error === "object" && "status" in error && Number(error.status) === 204) {
    errMsg = "Content not found.";
  } else {
    const fromServer = getMessageFromError(error);
    if (fromServer) {
      errMsg = fromServer;
    }
  }

  toast.error(errMsg);
}
