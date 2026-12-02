"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/admin/components/ui/button";
import { Input } from "@/admin/components/ui/input";
import { PageHeader } from "@/admin/components/shared/page-header";
import { PanelError } from "@/admin/components/shared/panel-error";
import { TableSkeleton } from "@/admin/components/shared/table-skeleton";
import { useAdminCoinTransactions } from "@/admin/api/coins/queries";
import type { AdminCoinTransaction } from "@/admin/api/coins/types";

const PAGE_SIZE = 20;
const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDate(value: string) {
    return new Intl.DateTimeFormat("en", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(value));
}

function typeLabel(type: AdminCoinTransaction["type"]) {
    return type === "CONTEST_REWARD" ? "Contest reward" : "Admin grant";
}

export function CoinsLedger() {
    const [userId, setUserId] = useState("");
    const [draftUserId, setDraftUserId] = useState("");
    const [filterError, setFilterError] = useState<string | null>(null);
    const [cursor, setCursor] = useState<string | undefined>(undefined);
    const [accumulated, setAccumulated] = useState<AdminCoinTransaction[]>([]);

    const query = useAdminCoinTransactions({
        limit: PAGE_SIZE,
        cursor,
        userId: userId || undefined,
    });

    const rows = cursor
        ? accumulated
        : (query.data?.transactions ?? []);
    const nextCursor = query.data?.nextCursor ?? null;

    const applyFilter = () => {
        const value = draftUserId.trim();
        if (value.length === 0) {
            setFilterError(null);
            setCursor(undefined);
            setAccumulated([]);
            setUserId("");
            return;
        }
        if (!UUID_RE.test(value)) {
            setFilterError("Please enter a valid user UUID.");
            return;
        }
        setFilterError(null);
        setCursor(undefined);
        setAccumulated([]);
        setUserId(value);
    };

    const clearFilter = () => {
        setFilterError(null);
        setCursor(undefined);
        setAccumulated([]);
        setUserId("");
        setDraftUserId("");
    };

    const loadMore = () => {
        if (!nextCursor) return;
        setAccumulated(rows);
        setCursor(nextCursor);
    };

    return (
        <div className="space-y-5">
            <PageHeader
                title="Coins"
                description="Coin ledger and admin grants"
                actions={
                    <Link href="/admin/coins/grant">
                        <Button type="button">
                            <Plus className="h-4 w-4" />
                            Grant coins
                        </Button>
                    </Link>
                }
            />

            <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                    <label
                        htmlFor="coins-user-filter"
                        className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                        Filter by user ID
                    </label>
                    <Input
                        id="coins-user-filter"
                        value={draftUserId}
                        onChange={(event) => {
                            setDraftUserId(event.target.value);
                            if (filterError) setFilterError(null);
                        }}
                        placeholder="User UUID (optional)"
                        aria-invalid={filterError ? true : undefined}
                        className="w-72"
                    />
                    {filterError ? (
                        <p className="text-xs text-destructive">{filterError}</p>
                    ) : null}
                </div>
                <Button
                    type="button"
                    variant="secondary"
                    onClick={applyFilter}
                >
                    Apply
                </Button>
                {userId || draftUserId ? (
                    <Button type="button" variant="ghost" onClick={clearFilter}>
                        Clear
                    </Button>
                ) : null}
            </div>

            {query.isLoading && rows.length === 0 ? (
                <TableSkeleton columns={6} />
            ) : null}

            {query.isError && rows.length === 0 ? (
                <PanelError
                    message="Could not load coin transactions."
                    onRetry={() => query.refetch()}
                />
            ) : null}

            {rows.length > 0 || query.data ? (
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                    <table className="min-w-full text-left text-[13px]">
                        <thead>
                            <tr className="border-b border-border bg-surface-lowest/80 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                <th className="px-3 py-2.5 font-medium">Amount</th>
                                <th className="px-3 py-2.5 font-medium">Type</th>
                                <th className="px-3 py-2.5 font-medium">
                                    Description
                                </th>
                                <th className="px-3 py-2.5 font-medium">User</th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Balance
                                </th>
                                <th className="px-3 py-2.5 font-medium">Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-3 py-10 text-center text-muted-foreground"
                                    >
                                        No coin transactions.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => (
                                    <tr
                                        key={row.id}
                                        className="border-b border-border/70 last:border-0"
                                    >
                                        <td className="px-3 py-3 font-mono tabular-nums text-primary">
                                            +{row.amount}
                                        </td>
                                        <td className="px-3 py-3 text-muted-foreground">
                                            {typeLabel(row.type)}
                                        </td>
                                        <td className="px-3 py-3 text-foreground">
                                            {row.contestTitle
                                                ? `${row.contestTitle}${
                                                      row.place
                                                          ? ` (place ${row.place})`
                                                          : ""
                                                  }`
                                                : row.description}
                                        </td>
                                        <td className="px-3 py-3 font-mono text-xs text-muted-foreground">
                                            {row.username ? (
                                                <span className="block text-foreground">
                                                    @{row.username}
                                                </span>
                                            ) : null}
                                            <span className="block truncate">
                                                {row.userId ?? "-"}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3 text-right font-mono tabular-nums text-muted-foreground">
                                            {row.balanceAfter}
                                        </td>
                                        <td className="px-3 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                                            {formatDate(row.createdAt)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            ) : null}

            {nextCursor ? (
                <div className="flex justify-center">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={loadMore}
                        disabled={query.isFetching}
                    >
                        {query.isFetching ? "Loading…" : "Load more"}
                    </Button>
                </div>
            ) : null}
        </div>
    );
}