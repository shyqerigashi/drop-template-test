"use client";

import { useFormContext } from "react-hook-form";

import { FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { FORM_BACKUP_ERROR_FIELD } from "@/lib/utils/server-validation-errors";

/** Renders pathless / unmapped API validation messages (hidden field + `FormMessage`). */
export function FormBackupServerError() {
  const { control } = useFormContext();

  return (
    <FormField
      control={control}
      name={FORM_BACKUP_ERROR_FIELD}
      render={({ field }) => (
        <FormItem className="space-y-0">
          <FormControl>
            <input type="hidden" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
