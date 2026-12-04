"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/admin/components/shared/page-header";
import { BeatForm } from "@/admin/components/beats/beat-form";
import { useCreateAdminBeatWithMedia } from "@/admin/api/beats/mutations";

export default function AdminNewBeatPage() {
    const router = useRouter();
    const create = useCreateAdminBeatWithMedia({
        onSuccess: (data) => {
            router.push(`/admin/beats/${data.id}`);
        },
    });

    return (
        <div className="space-y-5">
            <PageHeader
                title="New beat"
                description="Title, genres, audio, optional cover, and preview window."
            />
            <BeatForm
                mode="create"
                submitting={create.isPending}
                onSubmit={({ body, audioFile, coverFile }) => {
                    if (!audioFile) return;
                    create.mutate({
                        body,
                        audioFile,
                        coverFile,
                    });
                }}
            />
        </div>
    );
}
