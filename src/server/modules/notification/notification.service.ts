import {
    NotificationType,
    type Prisma,
} from "@/generated/prisma/client";
import { prisma } from "@/server/config/prisma";
import { publicUrl } from "@/server/config/r2";
import { objectStorage } from "@/server/lib/object-storage";
import { AppError } from "@/server/utils/global-error";
import type {
    ListNotificationsQuerySchema,
    MarkNotificationsReadSchema,
} from "./notification.validator";

export type NotificationActor = {
    id: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
};

export type NotificationTrackSummary = {
    id: string;
    title: string;
    coverUrl: string | null;
};

export type NotificationContestSummary = {
    id: string;
    title: string;
};

export type NotificationItem = {
    id: string;
    type: NotificationType;
    createdAt: string;
    readAt: string | null;
    actor: NotificationActor | null;
    track: NotificationTrackSummary | null;
    contest: NotificationContestSummary | null;
    place: number | null;
    coins: number | null;
};

export type NotificationPage = {
    items: NotificationItem[];
    nextCursor: string | null;
};

export type UnreadCountResult = {
    count: number;
};

export type MarkReadResult = {
    markedCount: number;
};

export type CreateNotificationInput = {
    recipientId: string;
    actorId?: string | null;
    type: NotificationType;
    trackId?: string | null;
    commentId?: string | null;
    contestId?: string | null;
    place?: number | null;
    coins?: number | null;
};

class NotificationService {
    public async createQuietly(
        input: CreateNotificationInput
    ): Promise<void> {
        if (input.actorId && input.recipientId === input.actorId) return;

        try {
            await prisma.notification.create({
                data: {
                    recipientId: input.recipientId,
                    actorId: input.actorId ?? null,
                    type: input.type,
                    trackId: input.trackId ?? null,
                    commentId: input.commentId ?? null,
                    contestId: input.contestId ?? null,
                    place: input.place ?? null,
                    coins: input.coins ?? null,
                },
            });
        } catch {
            // Fan-out must not fail the primary action (like / follow / comment / payout).
        }
    }

    /**
     * Notify each participant that contest results are out (best-effort, deduped
     * per contest+recipient). Winners also receive a separate CONTEST_WON item.
     */
    public async notifyContestResults(
        contestId: string,
        participantIds: string[]
    ): Promise<void> {
        const unique = [...new Set(participantIds)];
        for (const recipientId of unique) {
            try {
                const existing = await prisma.notification.findFirst({
                    where: {
                        recipientId,
                        type: NotificationType.CONTEST_RESULTS_OUT,
                        contestId,
                    },
                    select: { id: true },
                });
                if (existing) continue;

                await prisma.notification.create({
                    data: {
                        recipientId,
                        actorId: null,
                        type: NotificationType.CONTEST_RESULTS_OUT,
                        contestId,
                    },
                });
            } catch {
                // Best-effort; must not fail payout.
            }
        }
    }

    /**
     * Notify a single winner that coins were credited (best-effort, deduped per
     * contest+recipient+place).
     */
    public async notifyContestWin(params: {
        recipientId: string;
        contestId: string;
        place: number;
        coins: number;
    }): Promise<void> {
        try {
            const existing = await prisma.notification.findFirst({
                where: {
                    recipientId: params.recipientId,
                    type: NotificationType.CONTEST_WON,
                    contestId: params.contestId,
                    place: params.place,
                },
                select: { id: true },
            });
            if (existing) return;

            await prisma.notification.create({
                data: {
                    recipientId: params.recipientId,
                    actorId: null,
                    type: NotificationType.CONTEST_WON,
                    contestId: params.contestId,
                    place: params.place,
                    coins: params.coins,
                },
            });
        } catch {
            // Best-effort; must not fail payout.
        }
    }

    public async unreadCount(recipientId: string): Promise<number> {
        return prisma.notification.count({
            where: { recipientId, readAt: null },
        });
    }

    public async getUnreadCount(
        recipientId: string
    ): Promise<UnreadCountResult> {
        return { count: await this.unreadCount(recipientId) };
    }

    public async listNotifications(
        recipientId: string,
        query: ListNotificationsQuerySchema
    ): Promise<NotificationPage> {
        const limit = query.limit;
        let cursorCreatedAt: Date | undefined;

        if (query.cursor) {
            const cursorRow = await prisma.notification.findFirst({
                where: { id: query.cursor, recipientId },
                select: { createdAt: true },
            });
            if (!cursorRow) {
                throw new AppError("Invalid cursor", 400, "BAD_REQUEST");
            }
            cursorCreatedAt = cursorRow.createdAt;
        }

        const rows = await prisma.notification.findMany({
            where: {
                recipientId,
                ...(cursorCreatedAt
                    ? {
                          OR: [
                              { createdAt: { lt: cursorCreatedAt } },
                              {
                                  createdAt: cursorCreatedAt,
                                  id: { lt: query.cursor! },
                              },
                          ],
                      }
                    : {}),
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
            include: {
                actor: {
                    select: {
                        id: true,
                        username: true,
                        name: true,
                        avatarPath: true,
                    },
                },
                track: {
                    select: {
                        id: true,
                        title: true,
                        coverPath: true,
                    },
                },
                contest: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
            },
        });

        const page = rows.slice(0, limit);
        const items = await Promise.all(
            page.map(async (row) => {
                const coverUrl = row.track?.coverPath
                    ? await objectStorage.createSignedDownloadUrl(
                          row.track.coverPath
                      )
                    : null;

                return {
                    id: row.id,
                    type: row.type,
                    createdAt: row.createdAt.toISOString(),
                    readAt: row.readAt?.toISOString() ?? null,
                    actor: row.actor
                        ? {
                              id: row.actor.id,
                              username: row.actor.username,
                              name: row.actor.name,
                              avatarUrl: publicUrl(row.actor.avatarPath),
                          }
                        : null,
                    track: row.track
                        ? {
                              id: row.track.id,
                              title: row.track.title,
                              coverUrl,
                          }
                        : null,
                    contest: row.contest
                        ? {
                              id: row.contest.id,
                              title: row.contest.title,
                          }
                        : null,
                    place: row.place ?? null,
                    coins: row.coins ?? null,
                } satisfies NotificationItem;
            })
        );

        const nextCursor =
            rows.length > limit ? (page[page.length - 1]?.id ?? null) : null;

        return { items, nextCursor };
    }

    public async markRead(
        recipientId: string,
        payload: MarkNotificationsReadSchema
    ): Promise<MarkReadResult> {
        const now = new Date();
        const ids = payload.ids?.filter(Boolean);

        const where: Prisma.NotificationWhereInput = {
            recipientId,
            readAt: null,
            ...(ids && ids.length > 0 ? { id: { in: ids } } : {}),
        };

        const result = await prisma.notification.updateMany({
            where,
            data: { readAt: now },
        });

        return { markedCount: result.count };
    }
}

export const notificationService = new NotificationService();