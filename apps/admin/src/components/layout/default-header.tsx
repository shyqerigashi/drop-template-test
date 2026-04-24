import { Header } from "@/components/layout/header";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { ThemeSwitch } from "@/components/theme-switch";

export type DefaultHeaderProps = Omit<React.ComponentProps<typeof Header>, "fixed" | "children"> & {
  children?: React.ReactNode;
};

/** Fixed app header with optional middle content, theme toggle, and profile menu. */
export function DefaultHeader({ className, children, ...props }: DefaultHeaderProps) {
  return (
    <Header fixed className={className} {...props}>
      {children}
      <div className="ms-auto flex items-center space-x-4">
        <ThemeSwitch />
        <ProfileDropdown />
      </div>
    </Header>
  );
}
