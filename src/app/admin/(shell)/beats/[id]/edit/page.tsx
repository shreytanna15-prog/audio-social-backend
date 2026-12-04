"use client";

import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/admin/components/shared/page-header";
import { PanelError } from "@/admin/components/shared/panel-error";
import { TableSkeleton } from "@/admin/components/shared/table-skeleton";
import { BeatForm } from "@/admin/components/beats/beat-form";
import { useAdminBeat } from "@/admin/api/beats/queries";
import { useUpdateAdminBeatWithMedia } from "@/admin/api/beats/mutations";

export default function AdminEditBeatPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;
    const router = useRouter();
    const detail = useAdminBeat(id);
    const update = useUpdateAdminBeatWithMedia({
        onSuccess: () => {
            router.push(`/admin/beats/${id}`);
        },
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

    return (
        <div className="space-y-5">
            <PageHeader
                title="Edit beat"
                description={detail.data.title}
            />
            <BeatForm
                mode="edit"
                initial={detail.data}
                submitting={update.isPending}
                onSubmit={({ body, audioFile, coverFile }) => {
                    update.mutate({
                        id,
                        body,
                        audioFile,
                        coverFile,
                    });
                }}
            />
        </div>
    );
}
