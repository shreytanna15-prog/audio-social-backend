"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { Button } from "@/admin/components/ui/button";
import { Input } from "@/admin/components/ui/input";
import { PageHeader } from "@/admin/components/shared/page-header";
import { PanelError } from "@/admin/components/shared/panel-error";
import { TableSkeleton } from "@/admin/components/shared/table-skeleton";
import { useAdminBeats } from "@/admin/api/beats/queries";
import type { BeatsListParams } from "@/admin/api/beats/types";
import { cn } from "@/admin/lib/cn";

const STATUS_TABS: { id: BeatsListParams["status"]; label: string }[] = [
    { id: "ALL", label: "All" },
    { id: "ACTIVE", label: "Active" },
    { id: "ARCHIVED", label: "Archived" },
];

export function BeatsTable() {
    const router = useRouter();
    const [status, setStatus] =
        useState<BeatsListParams["status"]>("ALL");
    const [q, setQ] = useState("");
    const [search, setSearch] = useState("");
    const beats = useAdminBeats({ status, q: search || undefined });

    return (
        <div className="space-y-5">
            <PageHeader
                title="Beats"
                description="Curated catalog for studio Browse Beats"
                actions={
                    <Link href="/admin/beats/new">
                        <Button type="button">
                            <Plus className="h-4 w-4" />
                            New beat
                        </Button>
                    </Link>
                }
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1 border-b border-border pb-px">
                    {STATUS_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatus(tab.id)}
                            className={cn(
                                "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                                status === tab.id
                                    ? "bg-muted text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <form
                    className="flex gap-2"
                    onSubmit={(event) => {
                        event.preventDefault();
                        setSearch(q.trim());
                    }}
                >
                    <Input
                        value={q}
                        onChange={(event) => setQ(event.target.value)}
                        placeholder="Search title"
                        className="w-56"
                    />
                    <Button type="submit" variant="secondary">
                        Search
                    </Button>
                </form>
            </div>

            {beats.isLoading ? <TableSkeleton columns={7} /> : null}

            {beats.isError ? (
                <PanelError
                    message="Could not load beats."
                    onRetry={() => beats.refetch()}
                />
            ) : null}

            {beats.data ? (
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                    <table className="min-w-full text-left text-[13px]">
                        <thead>
                            <tr className="border-b border-border bg-surface-lowest/80 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                <th className="px-3 py-2.5 font-medium">Title</th>
                                <th className="px-3 py-2.5 font-medium">Status</th>
                                <th className="px-3 py-2.5 font-medium">
                                    Duration
                                </th>
                                <th className="px-3 py-2.5 font-medium">Audio</th>
                                <th className="px-3 py-2.5 font-medium" />
                            </tr>
                        </thead>
                        <tbody>
                            {beats.data.items.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-3 py-8 text-center text-muted-foreground"
                                    >
                                        No beats yet.
                                    </td>
                                </tr>
                            ) : (
                                beats.data.items.map((beat) => (
                                    <tr
                                        key={beat.id}
                                        className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/40"
                                        onClick={() =>
                                            router.push(`/admin/beats/${beat.id}`)
                                        }
                                    >
                                        <td className="px-3 py-2.5 font-medium">
                                            {beat.title}
                                        </td>
                                        <td className="px-3 py-2.5 font-mono text-xs tabular-nums">
                                            {beat.status}
                                        </td>
                                        <td className="px-3 py-2.5 font-mono text-xs tabular-nums">
                                            {beat.durationSec
                                                ? `${beat.durationSec}s`
                                                : "-"}
                                        </td>
                                        <td className="px-3 py-2.5 text-muted-foreground">
                                            {beat.audioPath ? "Ready" : "Missing"}
                                        </td>
                                        <td className="px-3 py-2.5 text-right">
                                            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            ) : null}
        </div>
    );
}
