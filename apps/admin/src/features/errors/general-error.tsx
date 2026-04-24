import { type ErrorComponentProps, useNavigate, useRouter } from "@tanstack/react-router";

import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { Button } from "@/components/ui/button";
import { getMessageFromError } from "@/lib/utils/api-error-payload";
import { cn } from "@/lib/utils/cn";

type GeneralErrorProps = React.HTMLAttributes<HTMLDivElement> &
  Partial<Pick<ErrorComponentProps, "error" | "reset">> & {
    minimal?: boolean;
  };

function describeThrownError(error: unknown): string {
  const fromApi = getMessageFromError(error);
  if (fromApi) {
    return fromApi;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }
  if (typeof error === "string" && error.trim()) {
    return error.trim();
  }
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function errorStack(error: unknown): string | null {
  if (error instanceof Error && error.stack?.trim()) {
    return error.stack;
  }
  return null;
}

function ErrorActions({
  history,
  navigate,
  reset,
}: {
  history: { go: (delta: number) => void };
  navigate: ReturnType<typeof useNavigate>;
  reset?: () => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      {reset ? (
        <Button size="sm" variant="default" onClick={() => reset()}>
          Try again
        </Button>
      ) : null}
      <Button size="sm" variant="outline" onClick={() => history.go(-1)}>
        Go Back
      </Button>
      <Button size="sm" onClick={() => navigate({ to: "/" })}>
        Back to Home
      </Button>
    </div>
  );
}

function StackTraceBlock({ stack }: { stack: string }) {
  return (
    <div className="mt-4 w-full overflow-auto rounded-md border p-3 text-left">
      <p className="mb-2 text-xs font-medium text-muted-foreground">Stack trace</p>
      <pre className="max-h-[min(50vh,28rem)] overflow-auto whitespace-pre-wrap break-words font-mono text-xs">
        {stack}
      </pre>
    </div>
  );
}

export function GeneralError({ className, minimal = false, error, reset }: GeneralErrorProps) {
  const navigate = useNavigate();
  const { history } = useRouter();
  const detail = error !== undefined ? describeThrownError(error) : null;
  const stack = error !== undefined ? errorStack(error) : null;
  const isDev = import.meta.env.VITE_DEVELOP === "true";
  const showStack = Boolean(isDev && stack);

  if (minimal) {
    return (
      <div className={cn("h-svh w-full", className)}>
        <div className="flex h-full w-full flex-col gap-4 p-4">
          <div className="flex w-full flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 text-left">
              <h1 className="text-sm font-semibold tracking-tight">
                {detail ? "Error" : "Something went wrong"}
              </h1>
              {detail ? (
                <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">
                  We apologize for the inconvenience. Please try again later.
                </p>
              )}
            </div>
            <ErrorActions history={history} navigate={navigate} reset={reset} />
          </div>
          {showStack ? <StackTraceBlock stack={stack!} /> : null}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <DefaultHeader />
      <Main className="flex min-h-[calc(100svh-4rem)] flex-col items-stretch">
        <div className="flex w-full flex-col gap-4 px-4 pt-6">
          <div className="flex w-full flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 text-left">
              <h1 className="text-sm font-semibold tracking-tight">{detail ? "Error" : "500"}</h1>
              {detail ? (
                <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Something went wrong.</span> We
                  apologize for the inconvenience. Please try again later.
                </p>
              )}
            </div>
            <ErrorActions history={history} navigate={navigate} reset={reset} />
          </div>
          {showStack ? <StackTraceBlock stack={stack!} /> : null}
        </div>
      </Main>
    </div>
  );
}
