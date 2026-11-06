"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { z } from "zod";
import { Plus, Pencil, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Frame, FramePanel, FrameFooter } from "@/components/reui/frame";
import {
  DataGrid,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import { EmptyState, ErrorState } from "@/components/shop/common";
import { useI18n } from "@/lib/i18n/provider";
import { localizedError, validationMessage } from "@/lib/i18n/errors";
import { macedonianGridI18n } from "@/lib/i18n/reui";
import { translate, type Language } from "@/lib/i18n/messages";
import { ApiError } from "@/lib/api/client";
import { catalogFormValues, type AdminField } from "@/lib/shop/admin-form";

interface Versioned {
  id: number;
  version: number;
}

function catalogError(error: Error, language: Language) {
  return language === "mk" && error instanceof ApiError && error.status === 409
    ? translate(
        language,
        "This record changed or is still in use. Reload the latest record, or remove its references before deleting it.",
      )
    : localizedError(error, language);
}
interface ManagerProps<R extends Versioned, C, U> {
  title: string;
  singular: string;
  queryKey: string[];
  fields: AdminField[];
  api: {
    list: () => Promise<R[]>;
    get: (id: number) => Promise<R>;
    create: (input: C) => Promise<R>;
    update: (id: number, input: U) => Promise<R>;
    delete: (id: number) => Promise<void>;
  };
  createSchema: z.ZodType<C>;
  updateSchema: z.ZodType<U>;
  createContext?: Record<string, number>;
  actions?: (record: R) => ReactNode;
  headingLevel?: 1 | 2;
}

export function CatalogManager<R extends Versioned, C, U>(
  props: ManagerProps<R, C, U>,
) {
  const { title, singular, queryKey, fields, api, actions } = props;
  const { t, language, money } = useI18n();
  const Heading = props.headingLevel === 2 ? "h2" : "h1";
  const client = useQueryClient();
  const records = useQuery({ queryKey, queryFn: api.list });
  const [editing, setEditing] = useState<R | "new" | null>(null);
  const [deleting, setDeleting] = useState<R | null>(null);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["admin"] }),
      client.invalidateQueries({ queryKey: ["catalog"] }),
    ]);
  }
  const remove = useMutation({
    mutationFn: (record: R) => api.delete(record.id),
    onSuccess: async () => {
      setDeleting(null);
      toast.success(t("Deleted successfully"));
      await refresh();
    },
  });
  const resetRemove = remove.reset;
  const data = useMemo(
    () =>
      (records.data ?? []).filter((record) =>
        fields.some(({ key }) =>
          `${record[key as keyof R] ?? ""} ${t(String(record[key as keyof R] ?? ""))}`
            .toLocaleLowerCase()
            .includes(search.trim().toLocaleLowerCase()),
        ),
      ),
    [records.data, fields, search, t],
  );
  const columns = useMemo<ColumnDef<DataGridFeatures, R>[]>(
    () => [
      ...fields
        .filter((field) => field.table !== false)
        .map((field): ColumnDef<DataGridFeatures, R> => ({
          id: field.key,
          accessorFn: (row) => row[field.key as keyof R],
          header: ({ column }) => (
            <DataGridColumnHeader title={t(field.label)} column={column} />
          ),
          cell: ({ row }) => {
            const value = row.original[field.key as keyof R];
            const display =
              field.type === "boolean"
                ? value
                  ? "Yes"
                  : "No"
                : (field.options?.find(
                    (option) => option.value === String(value ?? "none"),
                  )?.label ?? String(value ?? "—"));
            return (
              <span className="break-words">
                {field.key === "price" ? money(Number(value)) : t(display)}
              </span>
            );
          },
          size: field.key === "name" || field.key === "url" ? 240 : 160,
          meta: { skeleton: <Skeleton className="h-4 w-24" /> },
        })),
      {
        id: "actions",
        header: t("Actions"),
        enableSorting: false,
        size: actions ? 250 : 140,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            {actions?.(row.original)}
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={`${t("Edit {entity}", { entity: t(singular) })}: ${String(row.original[fields[0].key as keyof R])}`}
              onClick={() => setEditing(row.original)}
            >
              <Pencil aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={`${t("Delete {entity}", { entity: t(singular) })}: ${String(row.original[fields[0].key as keyof R])}`}
              onClick={() => {
                resetRemove();
                setDeleting(row.original);
              }}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ],
    [fields, t, money, actions, singular, resetRemove],
  );
  const table = useTable({
    features: dataGridFeatures,
    data,
    columns,
    getRowId: (record: R) => String(record.id),
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
  });
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <Heading className="text-2xl font-semibold tracking-tight">
            {t(title)}
          </Heading>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={records.isFetching}
            onClick={() => records.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            {t("Refresh")}
          </Button>
          <Button type="button" size="sm" onClick={() => setEditing("new")}>
            <Plus aria-hidden="true" />
            {t("Add {entity}", { entity: t(singular) })}
          </Button>
        </div>
      </div>
      <Frame spacing="default">
        <FramePanel>
          <Input
            aria-label={t("Search records")}
            placeholder={t("Search records")}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPagination((current) => ({ ...current, pageIndex: 0 }));
            }}
          />
        </FramePanel>
        {records.error ? (
          <FramePanel>
            <ErrorState error={records.error} retry={() => records.refetch()} />
          </FramePanel>
        ) : (
          <DataGrid
            table={table}
            recordCount={data.length}
            isLoading={records.isPending}
            i18n={language === "mk" ? macedonianGridI18n : undefined}
            tableLayout={{ dense: true }}
            tableClassNames={{ base: "min-w-[640px]" }}
            emptyMessage={
              <EmptyState
                title={t("No records to show")}
                description={t(
                  search
                    ? "Try another search."
                    : "Add your first record to get started.",
                )}
                action={t(search ? "Clear search" : "Add {entity}", {
                  entity: t(singular),
                })}
                onAction={() => (search ? setSearch("") : setEditing("new"))}
              />
            }
          >
            <FramePanel className="p-0">
              <DataGridScrollArea>
                <DataGridTable />
              </DataGridScrollArea>
            </FramePanel>
            <FrameFooter>
              <DataGridPagination />
            </FrameFooter>
          </DataGrid>
        )}
      </Frame>
      {editing && (
        <RecordEditor
          key={editing === "new" ? "new" : `${editing.id}-${editing.version}`}
          {...props}
          record={editing === "new" ? null : editing}
          close={() => setEditing(null)}
          reload={(record) => setEditing(record)}
          saved={refresh}
        />
      )}
      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setDeleting(null);
        }}
      >
        <AlertDialogContent
          onEscapeKeyDown={(event) => {
            if (remove.isPending) event.preventDefault();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("Delete {entity}?", { entity: t(singular) })}
            </AlertDialogTitle>
            <AlertDialogDescription className="sr-only">
              {t(
                "This cannot be undone. Records that are still in use may need to be archived or reassigned first.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p className="break-words text-sm font-medium">
            {deleting ? String(deleting[fields[0].key as keyof R]) : ""}
          </p>
          {remove.error && (
            <p role="alert" className="text-sm text-destructive">
              {catalogError(remove.error, language)}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>
              {t("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleting) remove.mutate(deleting);
              }}
            >
              {t(remove.isPending ? "Deleting…" : "Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function RecordEditor<R extends Versioned, C, U>({
  record,
  close,
  reload,
  saved,
  ...props
}: ManagerProps<R, C, U> & {
  record: R | null;
  close: () => void;
  reload: (record: R) => void;
  saved: () => Promise<void>;
}) {
  const { fields, singular, api, createSchema, updateSchema, createContext } =
    props;
  const { t, language } = useI18n();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map((field) => [
        field.key,
        String(
          (record ? record[field.key as keyof R] : undefined) ??
            field.defaultValue ??
            (field.nullable && field.type === "select" ? "none" : ""),
        ),
      ]),
    ),
  );
  const [issues, setIssues] = useState<Record<string, z.core.$ZodIssue>>({});
  const mutation = useMutation({
    mutationFn: async () => {
      const input = catalogFormValues(fields, values);
      return record
        ? api.update(
            record.id,
            updateSchema.parse({ ...input, version: record.version }),
          )
        : api.create(createSchema.parse({ ...input, ...createContext }));
    },
    onSuccess: async () => {
      toast.success(t("Saved successfully"));
      close();
      await saved();
    },
    onError: (error) => {
      if (error instanceof z.ZodError)
        setIssues(
          Object.fromEntries(
            error.issues.map((issue) => [String(issue.path[0]), issue]),
          ),
        );
    },
  });
  const latest = useMutation({
    mutationFn: () => api.get(record!.id),
    onSuccess: reload,
  });
  const pending = mutation.isPending || latest.isPending;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        showCloseButton={false}
        onEscapeKeyDown={(event) => {
          if (pending) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {t(record ? "Edit {entity}" : "Add {entity}", {
              entity: t(singular),
            })}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("Complete the fields below and save your changes.")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setIssues({});
            mutation.mutate();
          }}
        >
          <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
            {fields.map((field) => {
              const id = `admin-${field.key}`;
              const shared = {
                id,
                "aria-invalid": !!issues[field.key],
                "aria-describedby": issues[field.key]
                  ? `${id}-error`
                  : undefined,
              };
              return (
                <div key={field.key} className="flex flex-col gap-2">
                  <Label htmlFor={id}>{t(field.label)}</Label>
                  {field.type === "select" || field.type === "boolean" ? (
                    <Select
                      value={values[field.key]}
                      onValueChange={(value) =>
                        setValues((current) => ({
                          ...current,
                          [field.key]: value,
                        }))
                      }
                      disabled={pending}
                    >
                      <SelectTrigger {...shared} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          field.options ?? [
                            { value: "true", label: "Yes" },
                            { value: "false", label: "No" },
                          ]
                        ).map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {t(option.label)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : field.type === "textarea" ? (
                    <Textarea
                      {...shared}
                      value={values[field.key]}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  ) : (
                    <Input
                      {...shared}
                      type={field.type === "number" ? "number" : "text"}
                      step={field.type === "number" ? "any" : undefined}
                      value={values[field.key]}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  )}
                  {issues[field.key] && (
                    <p
                      id={`${id}-error`}
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {validationMessage(issues[field.key], language)}
                    </p>
                  )}
                  {field.key === "slug" && (
                    <p className="text-xs text-muted-foreground">
                      {t("Use lowercase Latin letters, numbers, and hyphens.")}
                    </p>
                  )}
                </div>
              );
            })}
          </fieldset>
          {mutation.error && !(mutation.error instanceof z.ZodError) && (
            <div role="alert" className="flex flex-col gap-2 text-sm">
              <p className="text-destructive">
                {catalogError(mutation.error, language)}
              </p>
              {mutation.error instanceof ApiError &&
                mutation.error.status === 409 &&
                record && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => latest.mutate()}
                  >
                    {t("Reload latest record")}
                  </Button>
                )}
            </div>
          )}
          {latest.error && (
            <p role="alert" className="text-sm text-destructive">
              {localizedError(latest.error, language)}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={close}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {t(pending ? "Saving…" : "Save changes")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
