import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Outlet, createRootRouteWithContext, useRouterState } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

import { AuthenticatedLayout } from "@/components/layout/authenticated-layout";
import { NavigationProgress } from "@/components/navigation-progress";
import { Toaster } from "@/components/ui/sonner";
import { GeneralError } from "@/features/errors/general-error";
import { NotFoundError } from "@/features/errors/not-found-error";
const AUTH_PATHS = ["/auth"];
const ERROR_PATHS = ["/401", "/403", "/404", "/500", "/503"];

function useShowAppLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAuthRoute = AUTH_PATHS.some((p) => pathname.startsWith(p));
  const isErrorRoute = ERROR_PATHS.some((p) => pathname === p || pathname.startsWith(p));
  return !isAuthRoute && !isErrorRoute;
}

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  component: () => {
    const showAppLayout = useShowAppLayout();
    return (
      <>
        <NavigationProgress />
        {showAppLayout ? (
          <AuthenticatedLayout>
            <Outlet />
          </AuthenticatedLayout>
        ) : (
          <Outlet />
        )}
        <Toaster duration={5000} position="bottom-left" />
        {import.meta.env.VITE_DEV_TOOLS === "true" && (
          <>
            <ReactQueryDevtools buttonPosition="bottom-left" />
            <TanStackRouterDevtools position="bottom-right" />
          </>
        )}
      </>
    );
  },
  errorComponent: GeneralError,
  notFoundComponent: NotFoundError,
});
