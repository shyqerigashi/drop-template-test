import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { Button } from "@/components/ui/button";

export function MaintenanceError() {
  return (
    <>
      <DefaultHeader />
      <Main className="flex min-h-[calc(100svh-4rem)] items-center justify-center">
        <div className="flex w-full flex-col items-center justify-center gap-2">
          <h1 className="text-[7rem] leading-tight font-bold">503</h1>
          <span className="font-medium">Website is under maintenance!</span>
          <p className="text-center text-muted-foreground">
            The site is not available at the moment. <br />
            We'll be back online shortly.
          </p>
          <div className="mt-6 flex gap-4">
            <Button variant="outline">Learn more</Button>
          </div>
        </div>
      </Main>
    </>
  );
}
