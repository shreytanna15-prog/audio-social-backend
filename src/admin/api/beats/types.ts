export type BeatStatus = "ACTIVE" | "ARCHIVED";

export type BeatAdmin = {
    id: string;
    title: string;
    genres: string[];
    audioPath: string | null;
    coverPath: string | null;
    audioUrl: string | null;
    coverUrl: string | null;
    durationSec: number;
    previewStartMs: number;
    previewDurationMs: number;
    status: BeatStatus;
    createdAt: string;
    updatedAt: string;
};

export type BeatsListParams = {
    q?: string;
    status?: "ACTIVE" | "ARCHIVED" | "ALL";
    page?: number;
    pageSize?: number;
};

export type BeatsListResponse = {
    items: BeatAdmin[];
    page: number;
    pageSize: number;
    total: number;
};

export type CreateBeatBody = {
    title: string;
    genres: string[];
    previewStartMs?: number;
    previewDurationMs?: number;
};

export type PatchBeatBody = Partial<CreateBeatBody>;

export type SignedUpload = {
    path: string;
    signedUrl: string;
    token?: string;
};

export type BeatAudioContentType =
    | "audio/wav"
    | "audio/x-wav"
    | "audio/mpeg"
    | "audio/mp4"
    | "audio/aac"
    | "audio/x-m4a";

export type BeatCoverContentType =
    | "image/jpeg"
    | "image/png"
    | "image/webp";
