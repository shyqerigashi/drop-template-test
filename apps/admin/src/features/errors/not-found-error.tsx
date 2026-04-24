import { useNavigate, useRouter } from "@tanstack/react-router";

import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { Button } from "@/components/ui/button";

export function NotFoundError() {
  const navigate = useNavigate();
  const { history } = useRouter();
  return (
    <>
      <DefaultHeader />
      <Main className="flex min-h-[calc(100svh-4rem)] items-center justify-center">
        <div className="flex w-full flex-col items-center justify-center gap-2">
          <h1 className="text-[7rem] leading-tight font-bold">404</h1>
          <span className="font-medium">Oops! Page Not Found!</span>
          <p className="text-center text-muted-foreground">
            It seems like the page you're looking for <br />
            does not exist or might have been removed.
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
