/** Encodes **`actorType`** and **`actorId`** for URL / table filter state (e.g. **`staff|<id>`**). */
export function formatActorParam(actorType: string, actorId: string): string {
  return `${actorType.trim()}|${actorId.trim()}`;
}

/** Parses **`formatActorParam`** output. */
export function parseActorParam(raw: unknown): { actorId?: string; actorType?: string } {
  if (typeof raw !== "string" || !raw.includes("|")) {
    return {};
  }
  const i = raw.indexOf("|");
  const actorType = raw.slice(0, i).trim();
  const actorId = raw.slice(i + 1).trim();
  if (!actorType || !actorId) {
    return {};
  }
  return { actorId, actorType };
}
