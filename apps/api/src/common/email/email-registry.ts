import type { RegisteredEmailTemplate } from "./email-template.types";

const globalEmailTemplates = new Map<string, RegisteredEmailTemplate>();

export function getGlobalEmailTemplateRegistry(): ReadonlyMap<string, RegisteredEmailTemplate> {
  return globalEmailTemplates;
}

/** Register a template on the global registry (call at module load). Throws on duplicate `id`. */
export function registerEmailTemplate<T extends RegisteredEmailTemplate>(def: T): T {
  if (globalEmailTemplates.has(def.id)) {
    throw new Error(`Duplicate email template id: ${def.id}`);
  }
  if (def.adminPreviewPayload !== undefined) {
    def.inputSchema.parse(def.adminPreviewPayload);
  }
  globalEmailTemplates.set(def.id, def);
  return def;
}
