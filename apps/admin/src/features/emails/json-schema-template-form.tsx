import { Plus, Trash2 } from "lucide-react";
import { type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface JsonSchemaObject {
  anyOf?: unknown[];
  default?: unknown;
  description?: string;
  items?: unknown;
  oneOf?: unknown[];
  properties?: Record<string, unknown>;
  required?: string[];
  type?: string | string[];
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

/** Opaque field surface on the muted template-inputs card (Input/Textarea default to transparent). */
const templateFieldBg = "bg-white dark:bg-background";

function displayStringForInput(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

/** Pick primary JSON Schema type (ignores `null` in unions). */
function primaryType(schema: JsonSchemaObject): string | undefined {
  const t = schema.type;
  if (typeof t === "string") {
    return t === "null" ? undefined : t;
  }
  if (Array.isArray(t)) {
    const hit = t.find((x) => x !== "null");
    return typeof hit === "string" ? hit : undefined;
  }
  return undefined;
}

/** Unwrap `anyOf` / `oneOf` to the first non-null-only schema. */
export function unwrapSchema(schema: unknown): JsonSchemaObject | null {
  if (!isRecord(schema)) {
    return null;
  }
  const s = schema as JsonSchemaObject;
  const union = s.anyOf ?? s.oneOf ?? undefined;
  if (Array.isArray(union)) {
    for (const branch of union) {
      if (!isRecord(branch)) {
        continue;
      }
      const b = branch as JsonSchemaObject;
      const pt = primaryType(b);
      if (pt && pt !== "null") {
        return unwrapSchema(branch) ?? b;
      }
    }
  }
  return s;
}

export function defaultValueFromJsonSchema(schema: unknown): unknown {
  const s = unwrapSchema(schema);
  if (!s) {
    return null;
  }
  if ("default" in s && s.default !== undefined) {
    return s.default;
  }
  const typ = primaryType(s);
  if (typ === "object" && s.properties && isRecord(s.properties)) {
    const required = new Set(
      Array.isArray(s.required) ? s.required.filter((x): x is string => typeof x === "string") : []
    );
    const out: Record<string, unknown> = {};
    for (const [key, propSchema] of Object.entries(s.properties)) {
      const child = defaultValueFromJsonSchema(propSchema);
      if (required.has(key) || child !== undefined) {
        out[key] = child;
      }
    }
    return out;
  }
  if (typ === "array") {
    return [];
  }
  if (typ === "string") {
    return "";
  }
  if (typ === "number" || typ === "integer") {
    return 0;
  }
  if (typ === "boolean") {
    return false;
  }
  return null;
}

function FieldShell({
  description,
  id,
  label,
  children,
}: {
  children: ReactNode;
  description?: string;
  id: string;
  label: string;
}) {
  return (
    <div className="grid gap-1.5 md:grid-cols-[minmax(9rem,11rem)_minmax(0,1fr)] md:items-start md:gap-x-3 md:gap-y-1">
      <Label className="md:pt-2" htmlFor={id}>
        {label}
      </Label>
      <div className="min-w-0">{children}</div>
      {description ? (
        <p className="text-muted-foreground text-xs md:col-span-2">{description}</p>
      ) : null}
    </div>
  );
}

function JsonSchemaValueEditor({
  label,
  path,
  schema,
  value,
  onChange,
}: {
  label: string;
  onChange: (next: unknown) => void;
  path: string;
  schema: unknown;
  value: unknown;
}) {
  const s = unwrapSchema(schema);
  if (!s) {
    return (
      <FieldShell id={path} label={label}>
        <Textarea
          className={`font-mono text-sm ${templateFieldBg}`}
          id={path}
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value) as unknown);
            } catch {
              onChange(e.target.value);
            }
          }}
          rows={3}
          value={typeof value === "string" ? value : JSON.stringify(value, null, 2)}
        />
      </FieldShell>
    );
  }

  const typ = primaryType(s);

  if (typ === "object" && s.properties && isRecord(s.properties)) {
    const required = new Set(
      Array.isArray(s.required) ? s.required.filter((x): x is string => typeof x === "string") : []
    );
    const obj = isRecord(value) ? value : {};
    return (
      <div className="space-y-4 rounded-md border p-3">
        <p className="text-sm font-medium">{label}</p>
        <div className="space-y-4">
          {Object.entries(s.properties).map(([key, propSchema]) => (
            <JsonSchemaValueEditor
              key={key}
              label={`${key}${required.has(key) ? " *" : ""}`}
              onChange={(next) => {
                onChange({ ...obj, [key]: next });
              }}
              path={`${path}.${key}`}
              schema={propSchema}
              value={obj[key]}
            />
          ))}
        </div>
      </div>
    );
  }

  if (typ === "array") {
    const itemSchema = s.items;
    const arr = Array.isArray(value) ? [...value] : [];
    const itemDefault = itemSchema !== undefined ? defaultValueFromJsonSchema(itemSchema) : {};

    return (
      <div className="space-y-2 rounded-md border p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">{label}</p>
          <Button
            className="h-8"
            onClick={() => onChange([...arr, itemDefault])}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus className="size-4" />
            Add
          </Button>
        </div>
        <div className="space-y-3">
          {arr.map((item, index) => (
            <div className="flex gap-2 rounded-md bg-muted/40 p-2" key={`${path}[${index}]`}>
              <div className="min-w-0 flex-1">
                <JsonSchemaValueEditor
                  label={`#${index + 1}`}
                  onChange={(next) => {
                    const nextArr = [...arr];
                    nextArr[index] = next;
                    onChange(nextArr);
                  }}
                  path={`${path}[${index}]`}
                  schema={itemSchema}
                  value={item}
                />
              </div>
              <Button
                aria-label="Remove row"
                className="mt-2 h-8 shrink-0 self-start md:mt-0 md:self-center"
                onClick={() => {
                  const nextArr = arr.filter((_, i) => i !== index);
                  onChange(nextArr);
                }}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (typ === "boolean") {
    return (
      <div className="flex items-center gap-2">
        <Switch checked={Boolean(value)} id={path} onCheckedChange={(c) => onChange(c)} />
        <Label className="font-normal" htmlFor={path}>
          {label}
        </Label>
      </div>
    );
  }

  if (typ === "number" || typ === "integer") {
    return (
      <FieldShell description={s.description} id={path} label={label}>
        <Input
          className={templateFieldBg}
          id={path}
          onChange={(e) => {
            const n =
              typ === "integer"
                ? Number.parseInt(e.target.value, 10)
                : Number.parseFloat(e.target.value);
            onChange(Number.isNaN(n) ? 0 : n);
          }}
          type="number"
          value={typeof value === "number" ? value : 0}
        />
      </FieldShell>
    );
  }

  return (
    <FieldShell description={s.description} id={path} label={label}>
      <Input
        className={templateFieldBg}
        id={path}
        onChange={(e) => onChange(e.target.value)}
        value={displayStringForInput(value)}
      />
    </FieldShell>
  );
}

/**
 * Controlled editor for Zod `toJSONSchema()` output (subset: object, string, number, boolean, array).
 */
export function JsonSchemaTemplateForm({
  schema,
  value,
  onChange,
}: {
  onChange: (next: unknown) => void;
  schema: unknown;
  value: unknown;
}) {
  const root = unwrapSchema(schema);
  const typ = root ? primaryType(root) : undefined;

  if (typ !== "object" || !root?.properties || !isRecord(root.properties)) {
    return (
      <div className="grid gap-2 md:grid-cols-[minmax(9rem,11rem)_minmax(0,1fr)] md:items-start md:gap-x-3">
        <Label className="md:pt-2" htmlFor="payload-json">
          Template data (JSON)
        </Label>
        <Textarea
          className={`font-mono text-sm min-h-[200px] ${templateFieldBg}`}
          id="payload-json"
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value) as unknown);
            } catch {
              /* Keep partial JSON while typing. */
            }
          }}
          value={
            typeof value === "object" && value !== null
              ? JSON.stringify(value, null, 2)
              : displayStringForInput(value)
          }
        />
        <p className="text-muted-foreground text-xs md:col-span-2">
          This template&apos;s input schema is not a simple object; edit JSON directly.
        </p>
      </div>
    );
  }

  const required = new Set(
    Array.isArray(root.required)
      ? root.required.filter((x): x is string => typeof x === "string")
      : []
  );
  const obj = isRecord(value) ? value : {};

  return (
    <div className="space-y-4">
      {Object.entries(root.properties).map(([key, propSchema]) => (
        <JsonSchemaValueEditor
          key={key}
          label={`${key}${required.has(key) ? " *" : ""}`}
          onChange={(next) => {
            onChange({ ...obj, [key]: next });
          }}
          path={key}
          schema={propSchema}
          value={obj[key]}
        />
      ))}
    </div>
  );
}
