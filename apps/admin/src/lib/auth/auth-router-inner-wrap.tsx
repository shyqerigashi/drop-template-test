import { AuthUIProviderTanstack } from "@daveyplate/better-auth-ui/tanstack";
import { Link, useRouter } from "@tanstack/react-router";
import { type ReactNode, useCallback, useMemo } from "react";

import { authClient } from "./client";

function pathnameToRouterTo(pathname: string, routerBasepath: string): string {
  if (routerBasepath === "/") {
    return pathname;
  }
  if (pathname === routerBasepath) {
    return "/";
  }
  if (pathname.startsWith(`${routerBasepath}/`)) {
    const rest = pathname.slice(routerBasepath.length);
    return rest.startsWith("/") ? rest : `/${rest}`;
  }
  return pathname;
}

function searchRecordFromUrl(url: URL): Record<string, string> | undefined {
  if (!url.search || url.search === "?") {
    return undefined;
  }
  return Object.fromEntries(new URLSearchParams(url.search.slice(1)));
}

export function AuthRouterInnerWrap({ children }: { children: ReactNode }) {
  const router = useRouter();

  const navigate = useCallback(
    (href: string) => {
      const url = new URL(href, window.location.origin);
      const to = pathnameToRouterTo(url.pathname, router.basepath);
      const search = searchRecordFromUrl(url);
      void router.navigate({
        ...(search ? { search } : {}),
        ...(url.hash ? { hash: url.hash } : {}),
        to,
      });
    },
    [router]
  );

  const replace = useCallback(
    (href: string) => {
      const url = new URL(href, window.location.origin);
      const to = pathnameToRouterTo(url.pathname, router.basepath);
      const search = searchRecordFromUrl(url);
      void router.navigate({
        ...(search ? { search } : {}),
        ...(url.hash ? { hash: url.hash } : {}),
        replace: true,
        to,
      });
    },
    [router]
  );

  const LinkComponent = useMemo(
    () =>
      function AuthUILink({
        href,
        className,
        children: linkChildren,
      }: {
        href: string;
        className?: string;
        children: ReactNode;
      }) {
        const routerInner = useRouter();
        const url = new URL(href, window.location.origin);
        const to = pathnameToRouterTo(url.pathname, routerInner.basepath);
        return (
          <Link className={className} to={to}>
            {linkChildren}
          </Link>
        );
      },
    []
  );

  return (
    <AuthUIProviderTanstack
      account={{ fields: ["name"] }}
      authClient={authClient}
      basePath="/auth"
      baseURL={typeof window !== "undefined" ? window.location.origin : undefined}
      credentials={{
        forgotPassword: true,
        passwordValidation: { minLength: 8 },
      }}
      changeEmail={false}
      Link={LinkComponent}
      magicLink
      navigate={navigate}
      redirectTo={import.meta.env.BASE_URL}
      replace={replace}
      signUp={{ fields: ["name"] }}
      social={{ providers: ["google"] }}
    >
      {children}
    </AuthUIProviderTanstack>
  );
}
