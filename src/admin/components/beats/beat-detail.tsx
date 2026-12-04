"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/admin/components/shared/page-header";
import { PanelError } from "@/admin/components/shared/panel-error";
import { TableSkeleton } from "@/admin/components/shared/table-skeleton";
import { Button } from "@/admin/components/ui/button";
import { BeatFilesPanel } from "@/admin/components/beats/beat-files-panel";
import { useAdminBeat } from "@/admin/api/beats/queries";
import {
    useArchiveAdminBeat,
    useDeleteAdminBeat,
    useUnarchiveAdminBeat,
} from "@/admin/api/beats/mutations";
import { TRACK_GENRE_LABELS } from "@/server/constants/track-genres";
import type { TrackGenreId } from "@/server/constants/track-genres";

export function BeatDetail() {
    const params = useParams<{ id: string }>();
    const id = params.id;
    const router = useRouter();
    const detail = useAdminBeat(id);
    const archive = useArchiveAdminBeat();
    const unarchive = useUnarchiveAdminBeat();
    const remove = useDeleteAdminBeat({
        onSuccess: () => router.push("/admin/beats"),
    });

    if (detail.isLoading) {
        return <TableSkeleton columns={4} rows={6} />;
    }

    if (detail.isError || !detail.data) {
        return (
            <PanelError
                message="Could not load beat."
                onRetry={() => detail.refetch()}
            />
        );
    }

    const beat = detail.data;
    const busy =
        archive.isPending || unarchive.isPending || remove.isPending;

    return (
        <div className="space-y-6">
            <PageHeader
                title={beat.title}
                description={`${beat.status}${beat.durationSec ? ` · ${beat.durationSec}s` : ""}`}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Link href={`/admin/beats/${id}/edit`}>
                            <Button type="button" variant="secondary">
                                Edit
                            </Button>
                        </Link>
                        {beat.status === "ACTIVE" ? (
                            <Button
                                type="button"
                                variant="secondary"
                                disabled={busy}
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            "Archive this beat? It will hide from the mobile catalog."
                                        )
                                    ) {
                                        archive.mutate(id);
                                    }
                                }}
                            >
                                Archive
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                variant="secondary"
                                disabled={busy || !beat.audioPath}
                                onClick={() => unarchive.mutate(id)}
                            >
                                Unarchive
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={busy}
                            onClick={() => {
                                if (
                                    window.confirm(
                                        "Hard delete this beat and its files? This cannot be undone."
                                    )
                                ) {
                                    remove.mutate(id);
                                }
                            }}
                        >
                            Delete
                        </Button>
                    </div>
                }
            />

            <div className="grid gap-4 md:grid-cols-2">
                <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
                    <h2 className="text-sm font-semibold">Metadata</h2>
                    <dl className="space-y-2 text-sm">
                        <div className="flex justify-between gap-4">
                            <dt className="text-muted-foreground">Genres</dt>
                            <dd className="text-right">
                                {beat.genres
                                    .map(
                                        (g) =>
                                            TRACK_GENRE_LABELS[g as TrackGenreId] ??
                                            g
                                    )
                                    .join(", ")}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                            <dt className="text-muted-foreground">Duration</dt>
                            <dd className="font-mono tabular-nums">
                                {beat.durationSec
                                    ? `${beat.durationSec}s`
                                    : "-"}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                            <dt className="text-muted-foreground">Preview</dt>
                            <dd className="font-mono tabular-nums">
                                {beat.previewStartMs / 1000}s +{" "}
                                {beat.previewDurationMs / 1000}s
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                            <dt className="text-muted-foreground">Created</dt>
                            <dd className="font-mono text-xs tabular-nums">
                                {new Date(beat.createdAt).toLocaleString()}
                            </dd>
                        </div>
                    </dl>
                </section>

                <BeatFilesPanel id={id} beat={beat} />
            </div>
        </div>
    );
}
