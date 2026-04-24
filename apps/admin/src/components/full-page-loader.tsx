import { Loader } from "lucide-react";

export function FullPageLoader() {
  return (
    <div className="h-svh grid place-items-center">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader className="h-5 w-5 animate-spin" />
        <span>Loading…</span>
      </div>
    </div>
  );
}
