import { prisma } from "@/server/config/prisma";
import { objectStorage } from "@/server/lib/object-storage";
import {
    buildBeatAudioPath,
    buildBeatCoverPath,
    buildBeatPrefix,
} from "@/server/lib/storage-path";
import { AppError } from "@/server/utils/global-error";
import type { Beat, BeatStatus, Prisma } from "@/generated/prisma/client";
import { v7 as uuidv7 } from "uuid";
import {
    AUDIO_EXT_BY_TYPE,
    COVER_EXT_BY_TYPE,
    type AdminListBeatsQuerySchema,
    type BeatAudioCompleteSchema,
    type BeatAudioUploadUrlSchema,
    type BeatCoverCompleteSchema,
    type BeatCoverUploadUrlSchema,
    type CreateBeatSchema,
    type MobileListBeatsQuerySchema,
    type PatchBeatSchema,
} from "./beat.validator";

type BeatRow = Beat;

export type BeatAdminDto = {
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

export type BeatMobileDto = {
    id: string;
    title: string;
    genres: string[];
    coverUrl: string | null;
    durationSec: number;
    previewStartMs: number;
    previewDurationMs: number;
};

export type BeatMobileDetailDto = BeatMobileDto & {
    audioUrl: string;
};

function assertPreviewWindow(
    previewStartMs: number,
    previewDurationMs: number,
    durationSec: number
) {
    if (durationSec <= 0) {
        return;
    }
    const durationMs = durationSec * 1000;
    if (previewStartMs >= durationMs) {
        throw new AppError(
            "previewStartMs must be within the audio duration",
            400,
            "BAD_REQUEST"
        );
    }
    if (previewStartMs + previewDurationMs > durationMs) {
        throw new AppError(
            "Preview window must fit within the audio duration",
            400,
            "BAD_REQUEST"
        );
    }
}

class BeatService {
    private async toAdminDto(beat: BeatRow): Promise<BeatAdminDto> {
        const [audioUrl, coverUrl] = await Promise.all([
            beat.audioPath
                ? objectStorage.createSignedDownloadUrl(beat.audioPath)
                : Promise.resolve(null),
            beat.coverPath
                ? objectStorage.createSignedDownloadUrl(beat.coverPath)
                : Promise.resolve(null),
        ]);

        return {
            id: beat.id,
            title: beat.title,
            genres: beat.genres,
            audioPath: beat.audioPath,
            coverPath: beat.coverPath,
            audioUrl,
            coverUrl,
            durationSec: beat.durationSec,
            previewStartMs: beat.previewStartMs,
            previewDurationMs: beat.previewDurationMs,
            status: beat.status,
            createdAt: beat.createdAt.toISOString(),
            updatedAt: beat.updatedAt.toISOString(),
        };
    }

    private async toMobileDto(beat: BeatRow): Promise<BeatMobileDto> {
        const coverUrl = beat.coverPath
            ? await objectStorage.createSignedDownloadUrl(beat.coverPath)
            : null;

        return {
            id: beat.id,
            title: beat.title,
            genres: beat.genres,
            coverUrl,
            durationSec: beat.durationSec,
            previewStartMs: beat.previewStartMs,
            previewDurationMs: beat.previewDurationMs,
        };
    }

    private async requireBeat(beatId: string): Promise<BeatRow> {
        const beat = await prisma.beat.findUnique({ where: { id: beatId } });
        if (!beat) {
            throw new AppError("Beat not found", 404, "RESOURCE_NOT_FOUND");
        }
        return beat;
    }

    private async requireActiveCatalogBeat(beatId: string): Promise<BeatRow> {
        const beat = await prisma.beat.findFirst({
            where: {
                id: beatId,
                status: "ACTIVE",
                audioPath: { not: null },
            },
        });
        if (!beat || !beat.audioPath) {
            throw new AppError("Beat not found", 404, "RESOURCE_NOT_FOUND");
        }
        return beat;
    }

    public async createBeat(payload: CreateBeatSchema): Promise<BeatAdminDto> {
        assertPreviewWindow(
            payload.previewStartMs,
            payload.previewDurationMs,
            0
        );

        const id = uuidv7();
        const beat = await prisma.beat.create({
            data: {
                id,
                title: payload.title,
                genres: payload.genres,
                previewStartMs: payload.previewStartMs,
                previewDurationMs: payload.previewDurationMs,
                status: "ACTIVE",
            },
        });

        return this.toAdminDto(beat);
    }

    public async listAdmin(query: AdminListBeatsQuerySchema): Promise<{
        items: BeatAdminDto[];
        page: number;
        pageSize: number;
        total: number;
    }> {
        const { page, pageSize, q, status } = query;
        const where: Prisma.BeatWhereInput = {};

        if (status !== "ALL") {
            where.status = status;
        }

        if (q) {
            where.title = { contains: q, mode: "insensitive" };
        }

        const [rows, total] = await Promise.all([
            prisma.beat.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.beat.count({ where }),
        ]);

        const items = await Promise.all(rows.map((row) => this.toAdminDto(row)));
        return { items, page, pageSize, total };
    }

    public async getAdminDetail(beatId: string): Promise<BeatAdminDto> {
        const beat = await this.requireBeat(beatId);
        return this.toAdminDto(beat);
    }

    public async patchBeat(
        beatId: string,
        payload: PatchBeatSchema
    ): Promise<BeatAdminDto> {
        const beat = await this.requireBeat(beatId);
        const previewStartMs = payload.previewStartMs ?? beat.previewStartMs;
        const previewDurationMs =
            payload.previewDurationMs ?? beat.previewDurationMs;

        assertPreviewWindow(
            previewStartMs,
            previewDurationMs,
            beat.durationSec
        );

        const updated = await prisma.beat.update({
            where: { id: beatId },
            data: {
                ...(payload.title != null ? { title: payload.title } : {}),
                ...(payload.genres != null ? { genres: payload.genres } : {}),
                ...(payload.previewStartMs != null
                    ? { previewStartMs: payload.previewStartMs }
                    : {}),
                ...(payload.previewDurationMs != null
                    ? { previewDurationMs: payload.previewDurationMs }
                    : {}),
            },
        });

        return this.toAdminDto(updated);
    }

    public async archiveBeat(beatId: string): Promise<BeatAdminDto> {
        await this.requireBeat(beatId);
        const updated = await prisma.beat.update({
            where: { id: beatId },
            data: { status: "ARCHIVED" },
        });
        return this.toAdminDto(updated);
    }

    public async unarchiveBeat(beatId: string): Promise<BeatAdminDto> {
        const beat = await this.requireBeat(beatId);
        if (!beat.audioPath) {
            throw new AppError(
                "Upload audio before unarchiving this beat",
                400,
                "BAD_REQUEST"
            );
        }
        const updated = await prisma.beat.update({
            where: { id: beatId },
            data: { status: "ACTIVE" },
        });
        return this.toAdminDto(updated);
    }

    public async deleteBeat(beatId: string): Promise<{ id: string }> {
        const beat = await this.requireBeat(beatId);
        const paths = [beat.audioPath, beat.coverPath].filter(
            (path): path is string => Boolean(path)
        );
        if (paths.length > 0) {
            await objectStorage.remove(paths);
        }
        await prisma.beat.delete({ where: { id: beatId } });
        return { id: beatId };
    }

    public async createAudioUploadUrl(
        beatId: string,
        payload: BeatAudioUploadUrlSchema
    ): Promise<{ path: string; signedUrl: string; token?: string }> {
        await this.requireBeat(beatId);
        const extension = AUDIO_EXT_BY_TYPE[payload.contentType];
        const path = buildBeatAudioPath(beatId, extension);
        const upload = await objectStorage.createSignedUploadUrl(
            path,
            payload.contentType
        );
        return {
            path: upload.path,
            signedUrl: upload.signedUrl,
            token: upload.token,
        };
    }

    public async completeAudioUpload(
        beatId: string,
        payload: BeatAudioCompleteSchema
    ): Promise<BeatAdminDto> {
        const beat = await this.requireBeat(beatId);
        const expectedPrefix = `${buildBeatPrefix(beatId)}/audio.`;
        if (!payload.path.startsWith(expectedPrefix)) {
            throw new AppError("Invalid audio path", 400, "BAD_REQUEST");
        }

        const exists = await objectStorage.objectExistsAtPath(payload.path);
        if (!exists) {
            throw new AppError(
                "Uploaded audio was not found",
                400,
                "BAD_REQUEST"
            );
        }

        assertPreviewWindow(
            beat.previewStartMs,
            beat.previewDurationMs,
            payload.durationSec
        );

        const previous = beat.audioPath;
        const updated = await prisma.beat.update({
            where: { id: beatId },
            data: {
                audioPath: payload.path,
                durationSec: payload.durationSec,
            },
        });

        if (previous && previous !== payload.path) {
            await objectStorage.remove([previous]);
        }

        return this.toAdminDto(updated);
    }

    public async createCoverUploadUrl(
        beatId: string,
        payload: BeatCoverUploadUrlSchema
    ): Promise<{ path: string; signedUrl: string; token?: string }> {
        await this.requireBeat(beatId);
        const extension = COVER_EXT_BY_TYPE[payload.contentType];
        const path = buildBeatCoverPath(beatId, extension);
        const upload = await objectStorage.createSignedUploadUrl(
            path,
            payload.contentType
        );
        return {
            path: upload.path,
            signedUrl: upload.signedUrl,
            token: upload.token,
        };
    }

    public async completeCoverUpload(
        beatId: string,
        payload: BeatCoverCompleteSchema
    ): Promise<BeatAdminDto> {
        const beat = await this.requireBeat(beatId);
        const expectedPrefix = `${buildBeatPrefix(beatId)}/cover.`;
        if (!payload.path.startsWith(expectedPrefix)) {
            throw new AppError("Invalid cover path", 400, "BAD_REQUEST");
        }

        const exists = await objectStorage.objectExistsAtPath(payload.path);
        if (!exists) {
            throw new AppError(
                "Uploaded cover was not found",
                400,
                "BAD_REQUEST"
            );
        }

        const previous = beat.coverPath;
        const updated = await prisma.beat.update({
            where: { id: beatId },
            data: { coverPath: payload.path },
        });

        if (previous && previous !== payload.path) {
            await objectStorage.remove([previous]);
        }

        return this.toAdminDto(updated);
    }

    public async listMobile(query: MobileListBeatsQuerySchema): Promise<{
        items: BeatMobileDto[];
        page: number;
        pageSize: number;
        total: number;
    }> {
        const { page, pageSize, q, genre } = query;
        const where: Prisma.BeatWhereInput = {
            status: "ACTIVE",
            audioPath: { not: null },
        };

        if (q) {
            where.title = { contains: q, mode: "insensitive" };
        }
        if (genre) {
            where.genres = { has: genre };
        }

        const [rows, total] = await Promise.all([
            prisma.beat.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.beat.count({ where }),
        ]);

        const items = await Promise.all(
            rows.map((row) => this.toMobileDto(row))
        );
        return { items, page, pageSize, total };
    }

    public async getMobileDetail(beatId: string): Promise<BeatMobileDetailDto> {
        const beat = await this.requireActiveCatalogBeat(beatId);
        const base = await this.toMobileDto(beat);
        const audioUrl = await objectStorage.createSignedDownloadUrl(
            beat.audioPath!
        );
        return { ...base, audioUrl };
    }
}

export const beatService = new BeatService();
