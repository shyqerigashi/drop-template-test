import { AuthQueryProvider } from "@daveyplate/better-auth-tanstack";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { AxiosError } from "axios";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { toast } from "sonner";

import { AuthRouterInnerWrap } from "@/lib/auth/auth-router-inner-wrap";
import { authClient } from "@/lib/auth/client";
import { handleServerError } from "@/lib/utils/handle-server-error";

import { ThemeProvider } from "./context/theme-provider";
// Generated Routes
import { routeTree } from "./routeTree.gen";
// Styles
import "./styles/index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    mutations: {
      onError: (error) => {
        handleServerError(error);

        if (error instanceof AxiosError) {
          if (error.response?.status === 304) {
            toast.error("Content not modified!");
          }
        }
      },
    },
    queries: {
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        if (import.meta.env.VITE_DEVELOP === "true") {
          console.warn({ error, failureCount });
        }

        if (failureCount >= 0 && import.meta.env.VITE_DEVELOP == "true") {
          return false;
        }
        if (failureCount > 3) {
          return false;
        }

        return !(error instanceof AxiosError && [401, 403].includes(error.response?.status ?? 0));
      },
      staleTime: 10 * 1000, // 10s
    },
  },
  queryCache: new QueryCache({
    onError: async (error) => {
      if (error instanceof AxiosError) {
        if (error.response?.status === 401) {
          toast.error("Session expired!");
          await authClient.signOut();
          const redirect = router.history.location.href;
          void router.navigate({ search: { redirect }, to: "/auth/sign-in" });
        }
        if (error.response?.status === 500) {
          toast.error("Internal Server Error!");
          // Only navigate to error page in production to avoid disrupting HMR in development
          if (import.meta.env.VITE_DEVELOP != "true") {
            void router.navigate({
              params: { error: "internal-server-error" },
              to: "/errors/$error",
            });
          }
        }
        if (error.response?.status === 403) {
          // Router.navigate("/forbidden", { replace: true });
        }
      }
    },
  }),
});

// Create a new router instance
const router = createRouter({
  InnerWrap: AuthRouterInnerWrap,
  basepath: import.meta.env.BASE_URL,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  routeTree,
});

// Register the router instance for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Render the app
const rootElement = document.getElementById("root")!;
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <AuthQueryProvider>
          <ThemeProvider>
            <RouterProvider router={router} />
          </ThemeProvider>
        </AuthQueryProvider>
      </QueryClientProvider>
    </StrictMode>
  );
}
