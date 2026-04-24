import { Eta } from "eta";

/** Escaped interpolations for plain-text subject lines. */
export const etaSubject = new Eta({ autoEscape: true, cache: false });

/** MJML/XML must not be HTML-escaped by the engine. Inputs are Zod-validated. */
export const etaMjml = new Eta({ autoEscape: false, cache: false });
