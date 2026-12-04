"use client";

import { useRef, useState } from "react";
import { Button } from "@/admin/components/ui/button";
import {
    useUploadBeatAudio,
    useUploadBeatCover,
} from "@/admin/api/beats/mutations";
import type { BeatAdmin } from "@/admin/api/beats/types";
import { cn } from "@/admin/lib/cn";
import { readAudioDurationSec } from "@/admin/lib/read-audio-duration";

type BeatFilesPanelProps = {
    id: string;
    beat: BeatAdmin;
    className?: string;
};

export function BeatFilesPanel({ id, beat, className }: BeatFilesPanelProps) {
    const uploadAudio = useUploadBeatAudio();
    const uploadCover = useUploadBeatCover();
    const audioInputRef = useRef<HTMLInputElement>(null);
    const coverInputRef = useRef<HTMLInputElement>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const busy = uploadAudio.isPending || uploadCover.isPending;

    return (
        <section
            className={cn(
                "space-y-3 rounded-2xl border border-border bg-card p-5",
                className
            )}
        >
            <h2 className="text-sm font-semibold">Files</h2>
            {beat.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={beat.coverUrl}
                    alt=""
                    className="h-24 w-24 rounded-lg border border-border object-cover"
                />
            ) : (
                <p className="text-sm text-muted-foreground">No cover uploaded.</p>
            )}
            <p className="text-sm text-muted-foreground">
                Audio: {beat.audioPath ? "uploaded" : "missing"}
                {beat.durationSec ? ` · ${beat.durationSec}s` : ""}
            </p>
            {beat.audioUrl ? (
                <audio controls src={beat.audioUrl} className="w-full" />
            ) : null}

            <div className="flex flex-wrap gap-2 pt-2">
                <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/wav,audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,.wav,.mp3,.m4a,.aac"
                    className="hidden"
                    onChange={async (event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        setUploadError(null);
                        try {
                            const durationSec = await readAudioDurationSec(file);
                            uploadAudio.mutate({
                                id,
                                file,
                                durationSec,
                            });
                        } catch (error) {
                            setUploadError(
                                error instanceof Error
                                    ? error.message
                                    : "Upload failed"
                            );
                        }
                    }}
                />
                <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        setUploadError(null);
                        uploadCover.mutate({ id, file });
                    }}
                />
                <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => audioInputRef.current?.click()}
                >
                    {beat.audioPath ? "Replace audio" : "Upload audio"}
                </Button>
                <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => coverInputRef.current?.click()}
                >
                    {beat.coverPath ? "Replace cover" : "Upload cover"}
                </Button>
            </div>
            {uploadError ? (
                <p className="text-xs text-destructive">{uploadError}</p>
            ) : null}
        </section>
    );
}
