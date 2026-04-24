import { adminContractRouter } from "api/admin-contract";
import { ImageIcon, Mail, Rocket, ScrollText, Shield } from "lucide-react";

import { Sidebar, SidebarContent, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";
import { useCanAccess } from "@/lib/auth/procedure-access";

import { NavGroup as NavGroupComponent } from "./nav-group";
import { SidebarBrand } from "./sidebar-brand";
import { type NavGroup } from "./types";

export function AppSidebar() {
  const canAccess = useCanAccess();

  const rocketsItems: NavGroup["items"] = canAccess(adminContractRouter.rockets.paginateRockets, {})
    ? [{ icon: Rocket, title: "Rockets", url: "/rockets" }]
    : [];

  const settingsItems: NavGroup["items"] = [
    ...(canAccess(adminContractRouter.staff.paginateStaff, {})
      ? [{ icon: Shield, title: "Staff", url: "/staff" }]
      : []),
    ...(canAccess(adminContractRouter.media.paginateMedia, {})
      ? [{ icon: ImageIcon, title: "Media", url: "/media" }]
      : []),
    ...(canAccess(adminContractRouter.emails.sendTemplateEmail, {})
      ? [{ icon: Mail, title: "Email", url: "/emails" }]
      : []),
    ...(canAccess(adminContractRouter.actionLogs.listActionLogs, {})
      ? [{ icon: ScrollText, title: "Action logs", url: "/action-logs" }]
      : []),
  ];

  return (
    <Sidebar collapsible="offcanvas" variant="sidebar">
      <SidebarHeader>
        <SidebarBrand />
      </SidebarHeader>
      <SidebarContent>
        {rocketsItems.length > 0 ? <NavGroupComponent items={rocketsItems} title="" /> : null}
        {settingsItems.length > 0 ? (
          <NavGroupComponent items={settingsItems} title="Settings" />
        ) : null}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
