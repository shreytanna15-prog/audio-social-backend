"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
    archiveAdminBeat,
    createAdminBeat,
    deleteAdminBeat,
    patchAdminBeat,
    unarchiveAdminBeat,
    uploadBeatAudioFile,
    uploadBeatCoverFile,
} from "@/admin/api/beats/api";
import { MUTATION_REGISTRY, QUERY_REGISTRY } from "@/admin/api/registry";
import type { MutationOptions } from "@/admin/api/types";
import type {
    BeatAdmin,
    CreateBeatBody,
    PatchBeatBody,
} from "@/admin/api/beats/types";
import { readAudioDurationSec } from "@/admin/lib/read-audio-duration";

async function invalidateBeats(
    queryClient: ReturnType<typeof useQueryClient>,
    id?: string
) {
    await queryClient.invalidateQueries({ queryKey: ["admin", "beats"] });
    if (id) {
        await queryClient.invalidateQueries({
            queryKey: QUERY_REGISTRY.beats.detail(id),
        });
    }
}

export type CreateBeatWithMediaInput = {
    body: CreateBeatBody;
    audioFile: File;
    coverFile: File | null;
};

export type UpdateBeatWithMediaInput = {
    id: string;
    body: PatchBeatBody;
    audioFile: File | null;
    coverFile: File | null;
};

export function useCreateAdminBeat(
    options?: MutationOptions<BeatAdmin, CreateBeatBody>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.create,
        mutationFn: createAdminBeat,
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient);
            toast.success("Beat created");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

/** Create metadata + audio (+ optional cover) as one job with a single toast. */
export function useCreateAdminBeatWithMedia(
    options?: MutationOptions<BeatAdmin, CreateBeatWithMediaInput>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.createWithMedia,
        mutationFn: async ({
            body,
            audioFile,
            coverFile,
        }: CreateBeatWithMediaInput) => {
            const beat = await createAdminBeat(body);
            const durationSec = await readAudioDurationSec(audioFile);
            await uploadBeatAudioFile(beat.id, audioFile, durationSec);
            if (coverFile) {
                await uploadBeatCoverFile(beat.id, coverFile);
            }
            return beat;
        },
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient, data.id);
            toast.success("Beat created");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

export function usePatchAdminBeat(
    options?: MutationOptions<
        BeatAdmin,
        { id: string; body: PatchBeatBody }
    >
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.update,
        mutationFn: ({ id, body }: { id: string; body: PatchBeatBody }) =>
            patchAdminBeat(id, body),
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient, variables.id);
            toast.success("Beat updated");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

/** Patch metadata and optional file replaces as one job with a single toast. */
export function useUpdateAdminBeatWithMedia(
    options?: MutationOptions<BeatAdmin, UpdateBeatWithMediaInput>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.updateWithMedia,
        mutationFn: async ({
            id,
            body,
            audioFile,
            coverFile,
        }: UpdateBeatWithMediaInput) => {
            let beat = await patchAdminBeat(id, body);
            if (audioFile) {
                const durationSec = await readAudioDurationSec(audioFile);
                beat = await uploadBeatAudioFile(id, audioFile, durationSec);
            }
            if (coverFile) {
                beat = await uploadBeatCoverFile(id, coverFile);
            }
            return beat;
        },
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient, variables.id);
            toast.success("Beat updated");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

export function useArchiveAdminBeat(
    options?: MutationOptions<BeatAdmin, string>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.archive,
        mutationFn: archiveAdminBeat,
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient, variables);
            toast.success("Beat archived");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

export function useUnarchiveAdminBeat(
    options?: MutationOptions<BeatAdmin, string>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.unarchive,
        mutationFn: unarchiveAdminBeat,
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient, variables);
            toast.success("Beat unarchived");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

export function useDeleteAdminBeat(
    options?: MutationOptions<{ id: string }, string>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.delete,
        mutationFn: deleteAdminBeat,
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient);
            toast.success("Beat deleted");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

export function useUploadBeatAudio(
    options?: MutationOptions<
        BeatAdmin,
        { id: string; file: File; durationSec: number }
    >
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.uploadAudio,
        mutationFn: ({
            id,
            file,
            durationSec,
        }: {
            id: string;
            file: File;
            durationSec: number;
        }) => uploadBeatAudioFile(id, file, durationSec),
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient, variables.id);
            toast.success("Audio uploaded");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}

export function useUploadBeatCover(
    options?: MutationOptions<BeatAdmin, { id: string; file: File }>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.beats.uploadCover,
        mutationFn: ({ id, file }: { id: string; file: File }) =>
            uploadBeatCoverFile(id, file),
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await invalidateBeats(queryClient, variables.id);
            toast.success("Cover uploaded");
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}
