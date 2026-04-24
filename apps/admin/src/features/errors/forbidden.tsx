import { useNavigate, useRouter } from "@tanstack/react-router";

import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { Button } from "@/components/ui/button";

export function ForbiddenError() {
  const navigate = useNavigate();
  const { history } = useRouter();
  return (
    <>
      <DefaultHeader />
      <Main className="flex min-h-[calc(100svh-4rem)] items-center justify-center">
        <div className="flex w-full flex-col items-center justify-center gap-2">
          <h1 className="text-[7rem] leading-tight font-bold">403</h1>
          <span className="font-medium">Access Forbidden</span>
          <p className="text-center text-muted-foreground">
            You don't have necessary permission <br />
            to view this resource.
          </p>
          <div className="mt-6 flex gap-4">
            <Button variant="outline" onClick={() => history.go(-1)}>
              Go Back
            </Button>
            <Button onClick={() => navigate({ to: "/" })}>Back to Home</Button>
          </div>
        </div>
      </Main>
    </>
  );
}
