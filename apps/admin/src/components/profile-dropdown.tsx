import { Link, useLocation, useNavigate } from "@tanstack/react-router";

import { SignOutDialog } from "@/components/sign-out-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import useDialogState from "@/hooks/use-dialog-state";
import { authClient } from "@/lib/auth/client";
import { getInitials } from "@/lib/utils/get-initials";

export function ProfileDropdown() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useDialogState();
  const session = authClient.useSession();

  const user = session?.data?.user;
  const isLoggedIn = Boolean(user);
  const displayName = user?.name ?? user?.email ?? "Account";
  const email = user?.email ?? "";
  const image = user?.image ?? undefined;
  const initials = getInitials(user?.name ?? null, email);

  if (!isLoggedIn) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            className="relative h-8 w-8 rounded-full"
            onClick={() =>
              navigate({
                search: { redirect: location.href },
                to: "/auth/sign-in",
              })
            }
            aria-label="Sign in"
          >
            <Avatar className="h-8 w-8">
              <AvatarFallback>?</AvatarFallback>
            </Avatar>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Sign in</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarImage src={image} alt={displayName} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col gap-1.5">
              <p className="text-sm leading-none font-medium">{displayName}</p>
              {email && <p className="text-xs leading-none text-muted-foreground">{email}</p>}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link to="/account/settings">
                Settings
                <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/account/security">
                Security
                <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setOpen(true)}>
            Sign out
            <DropdownMenuShortcut className="text-current">⇧⌘Q</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={Boolean(open)} onOpenChange={setOpen} />
    </>
  );
}
