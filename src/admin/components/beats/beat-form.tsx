"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
    MAX_TRACK_GENRES,
    TRACK_GENRES,
    TRACK_GENRE_LABELS,
} from "@/server/constants/track-genres";
import { Button } from "@/admin/components/ui/button";
import { Input } from "@/admin/components/ui/input";
import { Label } from "@/admin/components/ui/label";
import type {
    BeatAdmin,
    CreateBeatBody,
} from "@/admin/api/beats/types";
import { cn } from "@/admin/lib/cn";

function useObjectUrl(file: File | null) {
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file) {
            setUrl(null);
            return;
        }
        const next = URL.createObjectURL(file);
        setUrl(next);
        return () => URL.revokeObjectURL(next);
    }, [file]);

    return url;
}

const formSchema = z.object({
    title: z.string().trim().min(1, "Enter a title").max(120),
    genres: z
        .array(z.string())
        .min(1, "Pick at least one genre")
        .max(MAX_TRACK_GENRES),
    previewStartSec: z.number().min(0),
    previewDurationSec: z.number().min(5).max(30),
});

type FormValues = z.infer<typeof formSchema>;

export type BeatFormSubmit = {
    body: CreateBeatBody;
    audioFile: File | null;
    coverFile: File | null;
};

type BeatFormProps = {
    mode: "create" | "edit";
    initial?: BeatAdmin;
    submitting?: boolean;
    onSubmit: (payload: BeatFormSubmit) => void;
};

export function BeatForm({
    mode,
    initial,
    submitting = false,
    onSubmit,
}: BeatFormProps) {
    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: initial?.title ?? "",
            genres: initial?.genres ?? [],
            previewStartSec: (initial?.previewStartMs ?? 0) / 1000,
            previewDurationSec: (initial?.previewDurationMs ?? 15000) / 1000,
        },
    });

    const audioInputRef = useRef<HTMLInputElement>(null);
    const coverInputRef = useRef<HTMLInputElement>(null);
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const localAudioUrl = useObjectUrl(audioFile);
    const localCoverUrl = useObjectUrl(coverFile);

    const genres = form.watch("genres");
    const audioSrc = localAudioUrl ?? initial?.audioUrl ?? null;
    const coverSrc = localCoverUrl ?? initial?.coverUrl ?? null;

    return (
        <form
            className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-border bg-card p-5"
            onSubmit={form.handleSubmit((values) => {
                if (mode === "create" && !audioFile) {
                    setFileError("Choose an audio file");
                    return;
                }
                setFileError(null);
                onSubmit({
                    body: {
                        title: values.title,
                        genres: values.genres,
                        previewStartMs: Math.round(values.previewStartSec * 1000),
                        previewDurationMs: Math.round(
                            values.previewDurationSec * 1000
                        ),
                    },
                    audioFile,
                    coverFile,
                });
            })}
        >
            <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" {...form.register("title")} />
                {form.formState.errors.title ? (
                    <p className="text-xs text-destructive">
                        {form.formState.errors.title.message}
                    </p>
                ) : null}
            </div>

            <div className="space-y-2">
                <Label>Genres (1-{MAX_TRACK_GENRES})</Label>
                <div className="flex flex-wrap gap-1.5">
                    {TRACK_GENRES.map((id) => {
                        const selected = genres.includes(id);
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => {
                                    const next = selected
                                        ? genres.filter((g) => g !== id)
                                        : genres.length >= MAX_TRACK_GENRES
                                          ? genres
                                          : [...genres, id];
                                    form.setValue("genres", next, {
                                        shouldValidate: true,
                                    });
                                }}
                                className={cn(
                                    "rounded-md border px-2.5 py-1 text-xs transition-colors",
                                    selected
                                        ? "border-primary bg-primary/10 text-foreground"
                                        : "border-border text-muted-foreground hover:bg-muted/40"
                                )}
                            >
                                {TRACK_GENRE_LABELS[id]}
                            </button>
                        );
                    })}
                </div>
                {form.formState.errors.genres ? (
                    <p className="text-xs text-destructive">
                        {form.formState.errors.genres.message}
                    </p>
                ) : null}
            </div>

            <div className="space-y-3 border-t border-border pt-5">
                <h2 className="text-sm font-semibold">Files</h2>
                {coverSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={coverSrc}
                        alt=""
                        className="h-24 w-24 rounded-lg border border-border object-cover"
                    />
                ) : (
                    <p className="text-sm text-muted-foreground">
                        No cover uploaded.
                    </p>
                )}
                <p className="text-sm text-muted-foreground">
                    Audio:{" "}
                    {audioFile
                        ? audioFile.name
                        : initial?.audioPath
                          ? `uploaded${initial.durationSec ? ` · ${initial.durationSec}s` : ""}`
                          : "missing"}
                </p>
                {audioSrc ? (
                    <audio
                        key={audioSrc}
                        controls
                        src={audioSrc}
                        className="w-full"
                    />
                ) : null}
                {mode === "edit" && !audioFile ? (
                    <p className="text-xs text-muted-foreground">
                        Pick a file only if you want to replace the current
                        audio or cover.
                    </p>
                ) : null}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label>
                            Audio{mode === "create" ? " (required)" : ""}
                        </Label>
                        <input
                            ref={audioInputRef}
                            type="file"
                            accept="audio/wav,audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,.wav,.mp3,.m4a,.aac"
                            className="hidden"
                            onChange={(event) => {
                                const file = event.target.files?.[0] ?? null;
                                setAudioFile(file);
                                if (file) setFileError(null);
                            }}
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            disabled={submitting}
                            onClick={() => audioInputRef.current?.click()}
                        >
                            {audioFile
                                ? "Change audio"
                                : mode === "edit" && initial?.audioPath
                                  ? "Replace audio"
                                  : "Choose audio"}
                        </Button>
                    </div>
                    <div className="space-y-2">
                        <Label>Cover (optional)</Label>
                        <input
                            ref={coverInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(event) => {
                                const file = event.target.files?.[0] ?? null;
                                setCoverFile(file);
                            }}
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            disabled={submitting}
                            onClick={() => coverInputRef.current?.click()}
                        >
                            {coverFile
                                ? "Change cover"
                                : mode === "edit" && initial?.coverPath
                                  ? "Replace cover"
                                  : "Choose cover"}
                        </Button>
                    </div>
                </div>
                {fileError ? (
                    <p className="text-xs text-destructive">{fileError}</p>
                ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="previewStartSec">Preview start (s)</Label>
                    <Input
                        id="previewStartSec"
                        type="number"
                        step="0.1"
                        min={0}
                        {...form.register("previewStartSec", {
                            valueAsNumber: true,
                        })}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="previewDurationSec">
                        Preview duration (s)
                    </Label>
                    <Input
                        id="previewDurationSec"
                        type="number"
                        step="0.1"
                        min={5}
                        max={30}
                        {...form.register("previewDurationSec", {
                            valueAsNumber: true,
                        })}
                    />
                    <p className="text-xs text-muted-foreground">
                        Default 15s. Clamp 5-30s.
                    </p>
                </div>
            </div>

            <Button type="submit" disabled={submitting}>
                {mode === "create" ? "Create beat" : "Save changes"}
            </Button>
        </form>
    );
}
