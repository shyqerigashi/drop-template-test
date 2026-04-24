import { Outlet } from "@tanstack/react-router";

import { FullPageLoader } from "@/components/full-page-loader";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAuthRedirect } from "@/hooks/use-auth-redirect";
import { cn } from "@/lib/utils/cn";
import { getCookie } from "@/lib/utils/cookies";

interface AuthenticatedLayoutProps {
  children?: React.ReactNode;
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const { data, isPending } = useAuthRedirect({
    appendRedirect: true,
    if: "unauthenticated",
    to: "/auth/sign-in",
  });

  const defaultOpen = getCookie("sidebar_state") !== "false";

  if (isPending || !data?.user) {
    return <FullPageLoader />;
  }

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar />
      <SidebarInset
        className={cn(
          // Set content container, so we can use container queries
          "@container/content",

          // If layout is fixed, set the height
          // To 100svh to prevent overflow
          "has-data-[layout=fixed]:h-svh",

          // If layout is fixed and sidebar is inset,
          // Set the height to 100svh - spacing (total margins) to prevent overflow
          "peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]"
        )}
      >
        {children ?? <Outlet />}
      </SidebarInset>
    </SidebarProvider>
  );
}
