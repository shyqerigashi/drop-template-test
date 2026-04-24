import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { orpc } from "@/lib/api/orpc";
import { useSession } from "@/lib/auth/client";
import { formatDateTime } from "@/lib/utils/format-date-time";

interface ActionLogPayloadDrawerProps {
  logId: string | null;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function ActionLogPayloadDrawer({ logId, onOpenChange, open }: ActionLogPayloadDrawerProps) {
  const session = useSession();
  const isLoggedIn = Boolean(session?.data?.user);
  const resolvedLogId = logId ?? "";

  const { data, isPending } = useQuery({
    ...orpc.actionLogs.getActionLog.queryOptions({
      input: { logId: resolvedLogId },
    }),
    enabled: open && Boolean(logId) && isLoggedIn && resolvedLogId.length > 0,
  });

  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl" side="right">
        <SheetHeader className="border-b p-4 text-start">
          <SheetTitle className="line-clamp-2 text-start">
            {data?.summary ?? "Action log"}
          </SheetTitle>
          <SheetDescription asChild>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {data ? (
                <>
                  <span className="text-muted-foreground tabular-nums">
                    {formatDateTime(data.createdAt)}
                  </span>
                  <Badge variant="outline">{data.level}</Badge>
                  <span className="font-mono text-xs">{data.source}</span>
                </>
              ) : null}
            </div>
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col overflow-hidden px-4 pb-4 pt-3">
          {isPending ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : !data ? (
            <p className="text-muted-foreground text-sm">Could not load this entry.</p>
          ) : (
            <ScrollArea className="h-[min(32rem,calc(100vh-12rem))] rounded-md border">
              <pre className="p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all">
                {JSON.stringify(data.payload, null, 2)}
              </pre>
            </ScrollArea>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
