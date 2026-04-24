import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { orpc } from "@/lib/api/orpc";
import { handleServerError } from "@/lib/utils/handle-server-error";

export function RocketModelsDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [companySearchInput, setCompanySearchInput] = useState("");
  const [companySearch, setCompanySearch] = useState("");
  const [companyAutocompleteActive, setCompanyAutocompleteActive] = useState(false);
  const [rowEdits, setRowEdits] = useState<Record<string, { name: string; company: string }>>({});
  const [newRow, setNewRow] = useState({ company: "", name: "" });
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [modelsPage, setModelsPage] = useState(1);
  const modelsPageSize = 10;

  const modelsQuery = useQuery({
    ...orpc.rockets.paginateRocketModels.queryOptions({
      input: { limit: modelsPageSize, page: modelsPage },
    }),
    enabled: open,
  });
  const companyLabelsQuery = useQuery({
    ...orpc.rockets.listRocketLabels.queryOptions({
      input: {
        field: "company",
        limit: 10,
        q: companySearch.trim() || undefined,
      },
    }),
    enabled: open && companyAutocompleteActive,
  });

  const createMutation = useMutation(
    orpc.rockets.createRocketModel.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        toast.success("Model created");
        setNewRow({ company: "", name: "" });
        setModelsPage(1);
        void queryClient.invalidateQueries({ queryKey: orpc.rockets.key() });
      },
    })
  );
  const updateMutation = useMutation(
    orpc.rockets.updateRocketModel.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        toast.success("Model updated");
        void queryClient.invalidateQueries({ queryKey: orpc.rockets.key() });
      },
    })
  );
  const deleteMutation = useMutation(
    orpc.rockets.deleteRocketModel.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        toast.success("Model deleted");
        void queryClient.invalidateQueries({ queryKey: orpc.rockets.key() });
      },
    })
  );

  const companySuggestions = companyLabelsQuery.data?.items.map((item) => item.value) ?? [];
  const totalModels = modelsQuery.data?.totalItems ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalModels / modelsPageSize));

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCompanySearch(companySearchInput);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [companySearchInput]);
  const resetRowEdit = (model: { id: string; name: string; company: string }) => {
    setEditingRowId(null);
    setRowEdits((prev) => ({
      ...prev,
      [model.id]: { company: model.company, name: model.name },
    }));
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Rocket models</SheetTitle>
          <SheetDescription>
            Inline edit models and add new ones with the empty row.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-3 overflow-x-auto p-4">
          <table className="w-full min-w-lg border-collapse text-sm">
            <thead>
              <tr className="border-b">
                <th className="px-2 py-2 text-left">Model</th>
                <th className="px-2 py-2 text-left">Company</th>
                <th className="w-[1%] whitespace-nowrap px-2 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(modelsQuery.data?.items ?? []).map((model) => {
                const currentEdit = rowEdits[model.id] ?? {
                  company: model.company,
                  name: model.name,
                };
                const isEditing = editingRowId === model.id;
                return (
                  <tr key={model.id} className="border-b">
                    <td className="px-2 py-2">
                      {isEditing ? (
                        <Input
                          value={currentEdit.name}
                          onChange={(e) =>
                            setRowEdits((prev) => ({
                              ...prev,
                              [model.id]: { ...currentEdit, name: e.target.value },
                            }))
                          }
                        />
                      ) : (
                        <span>{model.name}</span>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {isEditing ? (
                        <Input
                          list="rocket-company-suggestions"
                          autoComplete="off"
                          value={currentEdit.company}
                          onFocus={() => {
                            setCompanyAutocompleteActive(true);
                            setCompanySearchInput(currentEdit.company);
                          }}
                          onChange={(e) => {
                            setCompanySearchInput(e.target.value);
                            setRowEdits((prev) => ({
                              ...prev,
                              [model.id]: { ...currentEdit, company: e.target.value },
                            }));
                          }}
                        />
                      ) : (
                        <span>{model.company}</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          type="button"
                          variant={isEditing ? "default" : "outline"}
                          onClick={() => {
                            if (isEditing) {
                              updateMutation.mutate(
                                {
                                  company: currentEdit.company.trim(),
                                  modelId: model.id,
                                  name: currentEdit.name.trim(),
                                },
                                {
                                  onSuccess: () => {
                                    setEditingRowId(null);
                                  },
                                }
                              );
                              return;
                            }
                            setEditingRowId(model.id);
                            setRowEdits((prev) => ({
                              ...prev,
                              [model.id]: { company: model.company, name: model.name },
                            }));
                          }}
                          disabled={
                            isEditing &&
                            (!currentEdit.name.trim() ||
                              !currentEdit.company.trim() ||
                              updateMutation.isPending)
                          }
                        >
                          {isEditing ? "Save" : "Edit"}
                        </Button>
                        {isEditing ? (
                          <Button
                            size="sm"
                            type="button"
                            variant="outline"
                            onClick={() => resetRowEdit(model)}
                          >
                            Cancel
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          type="button"
                          variant="destructive"
                          onClick={() => {
                            const confirmed = window.confirm(
                              `Delete model "${model.name}" from ${model.company}?`
                            );
                            if (!confirmed) {
                              return;
                            }
                            deleteMutation.mutate({ modelId: model.id });
                          }}
                          disabled={deleteMutation.isPending}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td className="px-2 py-2">
                  <Input
                    placeholder="Add model..."
                    value={newRow.name}
                    onChange={(e) => setNewRow((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </td>
                <td className="px-2 py-2">
                  <Input
                    list="rocket-company-suggestions"
                    autoComplete="off"
                    placeholder="Add company..."
                    value={newRow.company}
                    onFocus={() => {
                      setCompanyAutocompleteActive(true);
                      setCompanySearchInput(newRow.company);
                    }}
                    onChange={(e) => {
                      setCompanySearchInput(e.target.value);
                      setNewRow((prev) => ({ ...prev, company: e.target.value }));
                    }}
                  />
                </td>
                <td className="px-2 py-2 text-right">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      createMutation.mutate({
                        company: newRow.company.trim(),
                        name: newRow.name.trim(),
                      })
                    }
                    disabled={
                      !newRow.name.trim() || !newRow.company.trim() || createMutation.isPending
                    }
                  >
                    Add
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
          <datalist id="rocket-company-suggestions">
            {companySuggestions.map((company) => (
              <option key={company} value={company} />
            ))}
          </datalist>
          <div className="flex items-center justify-between text-sm">
            <p>
              Page {modelsPage} / {pageCount}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={modelsPage <= 1}
                onClick={() => setModelsPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={modelsPage >= pageCount}
                onClick={() => setModelsPage((p) => Math.min(pageCount, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
