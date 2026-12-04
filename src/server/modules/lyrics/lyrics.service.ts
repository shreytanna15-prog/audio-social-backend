import { Prisma, TrackStatus } from "@/generated/prisma/client";
import { prisma } from "@/server/config/prisma";
import { AppError } from "@/server/utils/global-error";
import type { PutTrackLyricsBodySchema } from "./lyrics.validator";

export type TrackLyricsLineDto = {
    text: string;
    timeMs: number | null;
};

export type TrackLyricsDto = {
    trackId: string;
    lines: TrackLyricsLineDto[];
    synced: boolean;
    updatedAt: string;
};

type LyricsLinesJson = TrackLyricsLineDto[];

function parseLines(value: Prisma.JsonValue): TrackLyricsLineDto[] {
    if (!Array.isArray(value)) {
        return [];
    }

    const lines: TrackLyricsLineDto[] = [];
    for (const item of value) {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            continue;
        }
        const text =
            "text" in item && typeof item.text === "string"
                ? item.text.trim()
                : "";
        if (!text) {
            continue;
        }
        const timeMs =
            "timeMs" in item &&
            (typeof item.timeMs === "number" || item.timeMs === null)
                ? item.timeMs
                : null;
        lines.push({
            text,
            timeMs:
                typeof timeMs === "number" && Number.isFinite(timeMs)
                    ? Math.max(0, Math.floor(timeMs))
                    : null,
        });
    }
    return lines;
}

function isSynced(lines: TrackLyricsLineDto[]): boolean {
    return lines.length > 0 && lines.every((line) => line.timeMs != null);
}

function hasLyricsContent(lines: TrackLyricsLineDto[]): boolean {
    return lines.length > 0;
}

class LyricsService {
    public async getLyrics(
        viewerId: string,
        trackId: string
    ): Promise<TrackLyricsDto> {
        const track = await this.requireReadableTrack(viewerId, trackId);
        const row = await prisma.trackLyrics.findUnique({
            where: { trackId: track.id },
        });

        if (!row) {
            throw new AppError("Lyrics not found", 404, "RESOURCE_NOT_FOUND");
        }

        return this.toDto(row.trackId, row.lines, row.updatedAt);
    }

    public async putLyrics(
        userId: string,
        trackId: string,
        payload: PutTrackLyricsBodySchema
    ): Promise<TrackLyricsDto> {
        const track = await this.requireOwnedDraft(userId, trackId);
        const lines = this.normalizeLines(payload.lines, track.durationMs);

        if (!hasLyricsContent(lines)) {
            throw new AppError(
                "At least one lyric line is required",
                400,
                "BAD_REQUEST"
            );
        }

        const row = await prisma.trackLyrics.upsert({
            where: { trackId: track.id },
            create: {
                trackId: track.id,
                lines: lines as unknown as Prisma.InputJsonValue,
            },
            update: {
                lines: lines as unknown as Prisma.InputJsonValue,
            },
        });

        return this.toDto(row.trackId, row.lines, row.updatedAt);
    }

    public async deleteLyrics(
        userId: string,
        trackId: string
    ): Promise<{ trackId: string }> {
        await this.requireOwnedDraft(userId, trackId);

        try {
            await prisma.trackLyrics.delete({ where: { trackId } });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2025"
            ) {
                throw new AppError(
                    "Lyrics not found",
                    404,
                    "RESOURCE_NOT_FOUND"
                );
            }
            throw error;
        }

        return { trackId };
    }

    private async requireReadableTrack(viewerId: string, trackId: string) {
        const track = await prisma.track.findUnique({
            where: { id: trackId },
            select: {
                id: true,
                userId: true,
                status: true,
                durationMs: true,
            },
        });

        if (!track) {
            throw new AppError("Track not found", 404, "RESOURCE_NOT_FOUND");
        }

        if (track.status === TrackStatus.PUBLISHED) {
            return track;
        }

        if (track.userId !== viewerId) {
            throw new AppError("Track not found", 404, "RESOURCE_NOT_FOUND");
        }

        return track;
    }

    private async requireOwnedDraft(userId: string, trackId: string) {
        const track = await prisma.track.findFirst({
            where: { id: trackId, userId },
            select: {
                id: true,
                status: true,
                durationMs: true,
            },
        });

        if (!track) {
            throw new AppError("Track not found", 404, "RESOURCE_NOT_FOUND");
        }

        if (track.status !== TrackStatus.DRAFT) {
            throw new AppError(
                "Published tracks are frozen. Unpublish to edit.",
                400,
                "BAD_REQUEST"
            );
        }

        return track;
    }

    private normalizeLines(
        lines: PutTrackLyricsBodySchema["lines"],
        durationMs: number
    ): TrackLyricsLineDto[] {
        const maxTimeMs = durationMs + 1000;
        const normalized: TrackLyricsLineDto[] = [];

        for (const line of lines) {
            const text = line.text.trim();
            if (!text) {
                continue;
            }

            let timeMs = line.timeMs;
            if (timeMs != null) {
                if (timeMs > maxTimeMs) {
                    throw new AppError(
                        `timeMs must be at most ${maxTimeMs}`,
                        400,
                        "BAD_REQUEST"
                    );
                }
                timeMs = Math.floor(timeMs);
            }

            normalized.push({ text, timeMs });
        }

        return normalized;
    }

    private toDto(
        trackId: string,
        linesJson: Prisma.JsonValue,
        updatedAt: Date
    ): TrackLyricsDto {
        const lines = parseLines(linesJson);
        return {
            trackId,
            lines,
            synced: isSynced(lines),
            updatedAt: updatedAt.toISOString(),
        };
    }
}

export const lyricsService = new LyricsService();

/** Exported for track DTO mappers / tests. */
export function lyricsLinesHaveContent(
    linesJson: Prisma.JsonValue | null | undefined
): boolean {
    if (linesJson == null) {
        return false;
    }
    return hasLyricsContent(parseLines(linesJson));
}

export type { LyricsLinesJson };
