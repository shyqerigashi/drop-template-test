import { Outlet, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { useAuthRedirect } from "@/hooks/use-auth-redirect";

export const Route = createFileRoute("/auth")({
  component: AuthLayout,
  validateSearch: z.object({
    redirect: z.string().optional(),
  }),
});

function AuthLayout() {
  const session = useAuthRedirect({ if: "authenticated", to: "/" });

  if (session.data?.user) {
    return null;
  }

  return (
    <div className="flex min-h-svh items-center justify-center">
      <Outlet />
    </div>
  );
}
