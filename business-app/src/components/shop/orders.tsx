"use client";
import { useI18n } from "@/lib/i18n/provider";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import {
  useTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import {
  DataGrid,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
  FrameFooter,
} from "@/components/reui/frame";
import { LocalizedFilters as Filters } from "./localized-filters";
import { macedonianGridI18n } from "@/lib/i18n/reui";
import { createFilterQuery } from "@/components/reui/filters/filters-query";
import type { FilterField } from "@/components/reui/filters/filters-types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/reui/badge";
import { shopApi } from "@/lib/api/client";
import type { ShopOrderResponse } from "@/lib/api/types";
import { matchesFilters } from "@/lib/shop/model";
import { EmptyState, ErrorState, OrderBadge } from "./common";

const fields: FilterField[] = [
  {
    id: "recipientName",
    label: "Customer",
    type: "text",
    operators: [
      { value: "contains", label: "contains" },
      { value: "not_contains", label: "does not contain" },
    ],
  },
  {
    id: "status",
    label: "Status",
    type: "select",
    options: ["PLACED", "CONFIRMED", "COMPLETED", "CANCELLED"].map((value) => ({
      value,
      label: value.charAt(0) + value.slice(1).toLowerCase(),
    })),
    operators: [
      { value: "is", label: "is" },
      { value: "is_not", label: "is not" },
    ],
  },
  {
    id: "paymentStatus",
    label: "Payment",
    type: "select",
    options: [
      { value: "UNPAID", label: "Unpaid" },
      { value: "PAID", label: "Paid" },
    ],
    operators: [
      { value: "is", label: "is" },
      { value: "is_not", label: "is not" },
    ],
  },
];

export function Orders() {
  const { t, money, language } = useI18n();

  const orders = useQuery({
    queryKey: ["orders"],
    queryFn: shopApi.shopOrders.list,
  });
  const [query, setQuery] = useState(() => createFilterQuery());
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: "id", desc: true },
  ]);
  const data = useMemo(
    () =>
      (orders.data ?? []).filter((order) =>
        matchesFilters(query, {
          recipientName: order.recipientName,
          status: order.status,
          paymentStatus: order.paymentStatus,
        }),
      ),
    [orders.data, query],
  );
  const columns = useMemo<ColumnDef<DataGridFeatures, ShopOrderResponse>[]>(
    () => [
      {
        id: "id",
        accessorKey: "id",
        header: ({ column }) => (
          <DataGridColumnHeader title={t("Order")} column={column} />
        ),
        cell: ({ row }) => (
          <Link
            href={`/admin/orders/${row.original.id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.orderNumber.startsWith("MOCK")
              ? row.original.orderNumber
              : `#${row.original.id}`}
            <span className="sr-only"> {t("— open order")}</span>
          </Link>
        ),
        size: 145,
        meta: { skeleton: <Skeleton className="h-4 w-20" /> },
      },
      {
        accessorKey: "recipientName",
        header: ({ column }) => (
          <DataGridColumnHeader title={t("Customer")} column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <p className="font-medium">{row.original.recipientName}</p>
            <p className="text-xs text-muted-foreground">{row.original.city}</p>
          </div>
        ),
        size: 220,
        meta: { skeleton: <Skeleton className="h-8 w-36" /> },
      },
      {
        accessorKey: "status",
        header: t("Status"),
        cell: ({ row }) => <OrderBadge status={row.original.status} />,
        size: 140,
        enableSorting: false,
      },
      {
        accessorKey: "paymentStatus",
        header: t("Payment"),
        cell: ({ row }) =>
          row.original.paymentStatus === "PAID" ? (
            <Badge variant="success-light">{t("Paid")}</Badge>
          ) : (
            <span className="text-muted-foreground">{t("Unpaid")}</span>
          ),
        size: 110,
        enableSorting: false,
      },
      {
        accessorKey: "total",
        header: ({ column }) => (
          <DataGridColumnHeader title={t("Total")} column={column} />
        ),
        cell: ({ row }) => money(row.original.total, row.original.currency),
        size: 150,
        meta: {
          headerClassName: "text-end [&>div]:justify-end",
          cellClassName: "text-end tabular-nums",
        },
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Button asChild size="icon-sm" variant="ghost">
            <Link
              href={`/admin/orders/${row.original.id}`}
              aria-label={t("View order {value0}", {
                value0: t(String(row.original.id)),
              })}
            >
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
        ),
        size: 60,
        enableSorting: false,
      },
    ],
    [t, money],
  );
  const table = useTable({
    features: dataGridFeatures,
    data,
    columns,
    getRowId: (row: ShopOrderResponse) => String(row.id),
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
  });
  return (
    <div className="site-container flex min-w-0 flex-col gap-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="section-label text-muted-foreground">
            {t("Behind the counter")}
          </p>
          <h1 className="page-heading">{t("Order workspace")}</h1>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={orders.isFetching}
          onClick={() => orders.refetch()}
        >
          <RefreshCw aria-hidden="true" />
          {t("Refresh")}
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { title: t("All orders"), value: orders.data?.length },
          {
            title: t("Awaiting confirmation"),
            value: orders.data?.filter((order) => order.status === "PLACED")
              .length,
          },
          {
            title: t("Completed"),
            value: orders.data?.filter((order) => order.status === "COMPLETED")
              .length,
          },
        ].map((stat) => (
          <Frame key={stat.title} spacing="default">
            <FramePanel>
              <div className="flex flex-col gap-2">
                <p className="text-xs text-muted-foreground">{t(stat.title)}</p>
                {orders.isPending ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight tabular-nums">
                    {stat.value ?? "—"}
                  </p>
                )}
              </div>
            </FramePanel>
          </Frame>
        ))}
      </div>
      <Frame spacing="default" className="min-w-0">
        <FrameHeader>
          <FrameTitle>{t("Order book")}</FrameTitle>
          <FrameDescription>
            {t("Review, confirm, and fulfill your orders.")}
          </FrameDescription>
        </FrameHeader>
        <FramePanel>
          <Filters
            fields={fields}
            query={query}
            size="sm"
            onQueryChange={(next) => {
              setQuery(next);
              setPagination((current) => ({ ...current, pageIndex: 0 }));
            }}
            showClear
            disabled={orders.isPending}
          />
        </FramePanel>
        {orders.error ? (
          <FramePanel>
            <ErrorState error={orders.error} retry={() => orders.refetch()} />
          </FramePanel>
        ) : (
          <DataGrid
            i18n={language === "mk" ? macedonianGridI18n : undefined}
            table={table}
            recordCount={data.length}
            isLoading={orders.isPending}
            tableLayout={{ dense: true }}
            tableClassNames={{ base: "min-w-[800px]" }}
            emptyMessage={
              <EmptyState
                title={t("No orders to show")}
                description={
                  query.rules.length
                    ? t("Try clearing your filters.")
                    : t("New checkouts will appear here.")
                }
                action={
                  query.rules.length
                    ? t("Clear filters")
                    : t("Explore collection")
                }
                onAction={
                  query.rules.length
                    ? () => setQuery(createFilterQuery())
                    : undefined
                }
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
    </div>
  );
}
