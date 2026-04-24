import { useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { useSession } from "@/lib/auth/client";

interface UseAuthRedirectOptions {
  /**
   * Where to redirect.
   */
  to: string;
  /**
   * Condition to redirect.
   */
  if: "authenticated" | "unauthenticated";
  /**
   * Append current location to `redirect` search param.
   * Only used when `if: "unauthenticated"`.
   */
  appendRedirect?: boolean;
}

export function useAuthRedirect({
  appendRedirect = false,
  if: condition,
  to,
}: UseAuthRedirectOptions) {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();

  useEffect(() => {
    if (session.isPending) {
      return;
    }

    const isLoggedIn = Boolean(session.data?.user);

    if (condition === "authenticated" && isLoggedIn) {
      void navigate({ to });
    } else if (condition === "unauthenticated" && !isLoggedIn) {
      void navigate({
        search: appendRedirect ? { redirect: location.href } : undefined,
        to,
      });
    }
  }, [
    session.isPending,
    session.data?.user,
    navigate,
    location.href,
    condition,
    to,
    appendRedirect,
  ]);

  return session;
}
