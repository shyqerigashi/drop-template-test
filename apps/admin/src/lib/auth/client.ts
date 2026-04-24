import { customSessionClient, jwtClient, magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authBasePath = `${import.meta.env.VITE_API_PREFIX || "/api"}/auth`;

export const authClient = createAuthClient({
  basePath: authBasePath,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [jwtClient(), customSessionClient(), magicLinkClient()],
});

export const { useSession } = authClient;
