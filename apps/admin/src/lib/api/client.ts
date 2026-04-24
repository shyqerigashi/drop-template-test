import { createORPCClient, onError } from "@orpc/client";
import { type ContractRouterClient } from "@orpc/contract";
import { type JsonifiedClient } from "@orpc/openapi-client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { adminContractRouter } from "api/admin-contract";

import { authClient } from "@/lib/auth/client";
import { isAbortError } from "@/lib/utils/is-abort-error";

export const apiBaseUrl = `${import.meta.env.VITE_API_DOMAIN || window.location.origin}${import.meta.env.VITE_API_PREFIX || "/api"}`;

export interface ApiClientContext {
  accessToken?: string;
}

let cachedTokenPromise: Promise<string | undefined> | null = null;

const getAccessToken = async () => {
  if (cachedTokenPromise) {
    return cachedTokenPromise;
  }

  cachedTokenPromise = (async () => {
    const { data, error } = await authClient.token();
    if (error || !data?.token) {
      cachedTokenPromise = null;
      return undefined;
    }
    return data.token;
  })();

  return cachedTokenPromise;
};

const link = new OpenAPILink<ApiClientContext>(adminContractRouter, {
  headers: async () => {
    const token = await getAccessToken();
    if (!token) {
      return {};
    }
    return { Authorization: `Bearer ${token}` };
  },
  interceptors: [
    onError((error) => {
      if (isAbortError(error)) {
        return;
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        error.status === 401
      ) {
        cachedTokenPromise = null;
      }

      // oxlint-disable-next-line no-console
      if (import.meta.env.VITE_DEVELOP == "true") {
        console.error("[oRPC]", error);
      }
    }),
  ],
  url: apiBaseUrl,
});

export const apiClient: JsonifiedClient<ContractRouterClient<typeof adminContractRouter>> =
  createORPCClient(link);
