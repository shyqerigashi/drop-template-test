import { StaffDirectoryCell } from "@/features/staff/staff-directory-cell";

const ACTOR_TYPE_LABELS: Record<string, string> = {
  staff: "Staff",
  system: "System",
};

function labelActorType(actorType: string | undefined): string {
  const t = actorType?.trim();
  if (!t) {
    return "";
  }
  return ACTOR_TYPE_LABELS[t] ?? t;
}

export interface ActorCellProps {
  /** Same field as action logs and media (`actorId` / `actorType`). */
  actorId?: string;
  actorType?: string;
}

/**
 * Table/detail cell for a typed actor: **staff** uses {@link StaffDirectoryCell}; others show a human-readable kind · id.
 */
export function ActorCell({ actorId, actorType }: ActorCellProps) {
  if (!actorType && !actorId) {
    return <span className="text-muted-foreground">—</span>;
  }
  const t = actorType?.trim();
  const id = actorId?.trim();
  if (t === "staff" && id) {
    return <StaffDirectoryCell staffId={id} />;
  }
  const typeLabel = labelActorType(actorType);
  const display = [typeLabel, id].filter(Boolean).join(" · ") || "—";
  return <span className="text-muted-foreground text-sm">{display}</span>;
}
