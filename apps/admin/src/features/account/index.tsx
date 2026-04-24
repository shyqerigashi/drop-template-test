import { Outlet } from "@tanstack/react-router";

import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { ThemeSwitch } from "@/components/theme-switch";
import { useAuthRedirect } from "@/hooks/use-auth-redirect";

export function Account() {
  const session = useAuthRedirect({
    appendRedirect: true,
    if: "unauthenticated",
    to: "/auth/sign-in",
  });

  if (session.isPending || !session.data?.user) {
    return null;
  }

  return (
    <>
      <Header>
        <div className="ms-auto flex items-center space-x-4">
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed>
        <div className="flex flex-1 flex-col space-y-2 overflow-hidden md:space-y-2 lg:flex-row lg:space-y-0 lg:space-x-12">
          <div className="flex w-full flex-1 overflow-y-auto p-1">
            <Outlet />
          </div>
        </div>
      </Main>
    </>
  );
}
