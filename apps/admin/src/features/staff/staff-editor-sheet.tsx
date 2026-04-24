"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormBackupServerError } from "@/components/form-backup-server-error";
import { RoleCheckboxGroup } from "@/components/role-checkbox-group";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { orpc } from "@/lib/api/orpc";
import { handleServerError } from "@/lib/utils/handle-server-error";
import {
  FORM_BACKUP_ERROR_FIELD,
  applyServerFieldErrors,
} from "@/lib/utils/server-validation-errors";
import {
  CreateStaffInputSchema,
  StaffRoleSchema,
  UpdateStaffInputSchema,
} from "~/modules/staff/staff.models";

import { staffDirectoryRoleOptions } from "./data/data";
import { type Staff } from "./data/schema";

const formBackupErrorField = { _formError: z.string().optional() };

const staffInviteFormSchema = CreateStaffInputSchema.omit({ populate: true, roles: true })
  .extend({
    ...formBackupErrorField,
    roles: z.array(StaffRoleSchema).min(1, "Select at least one role."),
  })
  .strict();

const staffEditFormSchema = UpdateStaffInputSchema.omit({
  populate: true,
  staffId: true,
})
  .extend({
    ...formBackupErrorField,
    email: z.string(),
    name: CreateStaffInputSchema.shape.name,
    roles: z.array(z.string()),
  })
  .strict();

type StaffInviteFormValues = z.infer<typeof staffInviteFormSchema>;
type StaffEditFormValues = z.infer<typeof staffEditFormSchema>;
type StaffDirectoryFormValues = StaffInviteFormValues | StaffEditFormValues;

export interface StaffEditorSheetProps {
  currentRow?: Staff;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  /** After close, when Radix finishes exit handling (sheet `Content` `onCloseAutoFocus`). */
  onClosed?: () => void;
}

export function StaffEditorSheet({
  currentRow,
  onClosed,
  onOpenChange,
  open,
}: StaffEditorSheetProps) {
  const isEdit = Boolean(currentRow);
  const queryClient = useQueryClient();

  const formSchema = useMemo(
    () => (isEdit ? staffEditFormSchema : staffInviteFormSchema),
    [isEdit]
  );

  const form = useForm<StaffDirectoryFormValues>({
    defaultValues: {
      _formError: "",
      email: "",
      name: "",
      roles: [],
    },
    resolver: standardSchemaResolver(formSchema),
  });

  const updateMutation = useMutation(
    orpc.staff.updateStaff.mutationOptions({
      onError: (error) => {
        applyServerFieldErrors(form.setError, error, { onUnmappedError: handleServerError });
      },
      onSuccess: () => {
        toast.success("Staff updated");
        void queryClient.invalidateQueries({
          queryKey: orpc.staff.key({ type: "query" }),
        });
        onOpenChange(false);
      },
    })
  );

  const createMutation = useMutation(
    orpc.staff.createStaff.mutationOptions({
      onError: (error) => {
        applyServerFieldErrors(form.setError, error, { onUnmappedError: handleServerError });
      },
      onSuccess: () => {
        toast.success("Invite sent — they will receive a sign-in link by email.");
        void queryClient.invalidateQueries({
          queryKey: orpc.staff.key({ type: "query" }),
        });
        onOpenChange(false);
      },
    })
  );

  const pending = updateMutation.isPending || createMutation.isPending;

  useEffect(() => {
    if (!open) {
      return;
    }
    if (isEdit && currentRow) {
      form.reset({
        _formError: "",
        email: currentRow.email,
        name: currentRow.name,
        roles: [...currentRow.roles],
      });
    } else if (!isEdit) {
      form.reset({ _formError: "", email: "", name: "", roles: [] });
    }
  }, [open, isEdit, currentRow, form]);

  const onSubmit = (values: StaffDirectoryFormValues) => {
    form.clearErrors(FORM_BACKUP_ERROR_FIELD);
    if (isEdit && currentRow) {
      updateMutation.mutate({
        populate: ["connectedAccounts"],
        roles: values.roles,
        staffId: currentRow.staffId,
      });
      return;
    }
    const inviteValues = values as StaffInviteFormValues;
    createMutation.mutate({
      email: inviteValues.email,
      name: inviteValues.name.trim(),
      populate: ["connectedAccounts"],
      roles: inviteValues.roles,
    });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(state) => {
        if (!state) {
          form.reset();
        }
        onOpenChange(state);
      }}
    >
      <SheetContent className="flex w-full flex-col sm:max-w-lg" onClosed={onClosed}>
        <SheetHeader className="text-start">
          <SheetTitle>{isEdit ? "Edit staff" : "Invite staff"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Update roles for this staff account. Uncheck all roles and save to remove access."
              : "Creates the staff record and emails them a magic link to sign in."}
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            id="staff-roles-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-1 flex-col space-y-4 overflow-y-auto px-4 pb-4"
          >
            <FormBackupServerError />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ada Lovelace"
                      disabled={isEdit}
                      autoComplete="name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      disabled={isEdit}
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="roles"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Roles</FormLabel>
                  <FormControl>
                    <RoleCheckboxGroup
                      onChange={field.onChange}
                      options={staffDirectoryRoleOptions.map(({ label, value }) => ({
                        label,
                        value,
                      }))}
                      value={field.value}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <SheetFooter className="flex-row justify-end border-t pt-4">
          <Button type="submit" form="staff-roles-form" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
