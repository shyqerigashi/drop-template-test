import { createFileRoute, Navigate } from "@tanstack/react-router";
import { adminContractRouter } from "api/admin-contract";

import { useCanAccess } from "@/lib/auth/procedure-access";

export const Route = createFileRoute("/")({
  component: IndexRedirect,
});

function IndexRedirect() {
  const canAccess = useCanAccess();

  if (canAccess(adminContractRouter.staff.paginateStaff, {})) {
    return <Navigate to="/staff" />;
  }
  if (canAccess(adminContractRouter.rockets.paginateRockets, {})) {
    return <Navigate to="/rockets" />;
  }
  return <Navigate to="/account" />;
}
