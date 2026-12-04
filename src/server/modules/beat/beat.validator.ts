import { z } from "@/server/lib/zod";
import {
    MAX_TRACK_GENRES,
    TRACK_GENRES,
} from "@/server/constants/track-genres";

const genreIdSchema = z.enum(TRACK_GENRES);

const genresSchema = z
    .array(genreIdSchema)
    .min(1)
    .max(MAX_TRACK_GENRES)
    .refine((ids) => new Set(ids).size === ids.length, {
        message: "genres must be unique",
    });

const COVER_CONTENT_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
] as const;

const AUDIO_CONTENT_TYPES = [
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp4",
    "audio/aac",
    "audio/x-m4a",
] as const;

export const BEAT_PREVIEW_DURATION_MIN_MS = 5_000;
export const BEAT_PREVIEW_DURATION_MAX_MS = 30_000;
export const BEAT_PREVIEW_DURATION_DEFAULT_MS = 15_000;

export const createBeatSchema = z
    .object({
        title: z.string().trim().min(1).max(120),
        genres: genresSchema,
        previewStartMs: z.number().int().min(0).default(0),
        previewDurationMs: z
            .number()
            .int()
            .min(BEAT_PREVIEW_DURATION_MIN_MS)
            .max(BEAT_PREVIEW_DURATION_MAX_MS)
            .default(BEAT_PREVIEW_DURATION_DEFAULT_MS),
    })
    .openapi("CreateBeatBody");

export type CreateBeatSchema = z.infer<typeof createBeatSchema>;

export const patchBeatSchema = z
    .object({
        title: z.string().trim().min(1).max(120).optional(),
        genres: genresSchema.optional(),
        previewStartMs: z.number().int().min(0).optional(),
        previewDurationMs: z
            .number()
            .int()
            .min(BEAT_PREVIEW_DURATION_MIN_MS)
            .max(BEAT_PREVIEW_DURATION_MAX_MS)
            .optional(),
    })
    .openapi("PatchBeatBody");

export type PatchBeatSchema = z.infer<typeof patchBeatSchema>;

export const adminListBeatsQuerySchema = z
    .object({
        q: z.string().trim().optional(),
        status: z.enum(["ACTIVE", "ARCHIVED", "ALL"]).default("ALL"),
        page: z.coerce.number().int().min(1).default(1),
        pageSize: z.coerce.number().int().min(1).max(50).default(20),
    })
    .openapi("AdminListBeatsQuery");

export type AdminListBeatsQuerySchema = z.infer<typeof adminListBeatsQuerySchema>;

export const mobileListBeatsQuerySchema = z
    .object({
        q: z.string().trim().optional(),
        genre: genreIdSchema.optional(),
        page: z.coerce.number().int().min(1).default(1),
        pageSize: z.coerce.number().int().min(1).max(50).default(20),
    })
    .openapi("MobileListBeatsQuery");

export type MobileListBeatsQuerySchema = z.infer<
    typeof mobileListBeatsQuerySchema
>;

export const beatAudioUploadUrlSchema = z
    .object({
        contentType: z.enum(AUDIO_CONTENT_TYPES),
    })
    .openapi("BeatAudioUploadUrlBody");

export type BeatAudioUploadUrlSchema = z.infer<typeof beatAudioUploadUrlSchema>;

export const beatAudioCompleteSchema = z
    .object({
        path: z.string().trim().min(1),
        durationSec: z.number().int().min(1).max(3600),
    })
    .openapi("BeatAudioCompleteBody");

export type BeatAudioCompleteSchema = z.infer<typeof beatAudioCompleteSchema>;

export const beatCoverUploadUrlSchema = z
    .object({
        contentType: z.enum(COVER_CONTENT_TYPES),
    })
    .openapi("BeatCoverUploadUrlBody");

export type BeatCoverUploadUrlSchema = z.infer<typeof beatCoverUploadUrlSchema>;

export const beatCoverCompleteSchema = z
    .object({
        path: z.string().trim().min(1),
    })
    .openapi("BeatCoverCompleteBody");

export type BeatCoverCompleteSchema = z.infer<typeof beatCoverCompleteSchema>;

export const AUDIO_EXT_BY_TYPE: Record<
    (typeof AUDIO_CONTENT_TYPES)[number],
    string
> = {
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/aac": "aac",
    "audio/x-m4a": "m4a",
};

export const COVER_EXT_BY_TYPE: Record<
    (typeof COVER_CONTENT_TYPES)[number],
    string
> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};
