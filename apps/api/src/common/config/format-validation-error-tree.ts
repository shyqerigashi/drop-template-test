import { treeifyError, type ZodError } from "zod";

interface ErrorTreeNode {
  errors: string[];
  properties?: Record<string, ErrorTreeNode>;
  items?: ErrorTreeNode[];
}

/**
 * Plain JSON tree: path segments are own keys alongside optional `errors` and `items`. A node that
 * only has messages (no nested segments, no `items`) is a bare string array.
 */
export type ValidationErrorJson = string[] | ValidationErrorJsonNode;

export interface ValidationErrorJsonNode {
  errors?: string[];
  items?: (ValidationErrorJson | null)[];
  [segment: string]: ValidationErrorJson | (ValidationErrorJson | null)[] | undefined;
}

function errorTreeToJson(node: ErrorTreeNode): ValidationErrorJson {
  const { errors, properties: props, items } = node;
  const keys = props ? Object.keys(props) : [];
  const itemLen = items?.length ?? 0;

  if (keys.length === 0 && itemLen === 0) {
    return errors.length !== 0 ? errors.slice() : {};
  }

  const out: ValidationErrorJsonNode = {};
  if (errors.length !== 0) {
    out.errors = errors.slice();
  }
  if (props !== undefined && keys.length !== 0) {
    keys.sort();
    for (const k of keys) {
      out[k] = errorTreeToJson(props[k]);
    }
  }
  if (itemLen !== 0 && items !== undefined) {
    out.items = items.map((child) => (child ? errorTreeToJson(child) : null));
  }
  return out;
}

/**
 * Renders a {@link treeifyError} structure as indented JSON (2-space indent).
 */
export function formatValidationErrorTree(error: ZodError): string {
  const root = treeifyError(error) as ErrorTreeNode;
  const json = errorTreeToJson(root);
  const text = JSON.stringify(json, null, 2);
  return text === "{}" ? error.message : text;
}
