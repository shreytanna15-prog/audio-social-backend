import {
    CoinTransactionType,
    Prisma,
    type CoinTransaction,
} from "@/generated/prisma/client";
import { prisma } from "@/server/config/prisma";
import { AppError } from "@/server/utils/global-error";
import type {
    AdminCoinTransactionsQuerySchema,
    AdminGrantCoinsSchema,
    WalletHistoryQuerySchema,
} from "./wallet.validator";

export type CoinTransactionDto = {
    id: string;
    amount: number;
    balanceAfter: number;
    type: CoinTransactionType;
    description: string;
    referenceId: string | null;
    createdAt: string;
    userId?: string;
    username?: string;
    /** CONTEST_REWARD only: contest name + winning place band. */
    contestTitle?: string;
    place?: number;
};

export type WalletDto = {
    balance: number;
    transactions: CoinTransactionDto[];
    nextCursor: string | null;
};

export type AdminGrantResult = {
    userId: string;
    grantedAmount: number;
    newBalance: number;
};

export type CreditCoinsParams = {
    userId: string;
    amount: number;
    type: CoinTransactionType;
    description: string;
    referenceId?: string | null;
};

function toTransactionDto(
    row: CoinTransaction,
    includeUserId = false
): CoinTransactionDto {
    return {
        id: row.id,
        amount: row.amount,
        balanceAfter: row.balanceAfter,
        type: row.type,
        description: row.description,
        referenceId: row.referenceId,
        createdAt: row.createdAt.toISOString(),
        ...(includeUserId ? { userId: row.userId } : {}),
    };
}

function isUniqueViolation(error: unknown): boolean {
    return (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
    );
}

class WalletService {
    public async creditCoins(params: CreditCoinsParams): Promise<{
        newBalance: number;
        transaction: CoinTransaction;
        idempotent: boolean;
    }> {
        if (params.amount <= 0) {
            throw new AppError(
                "Credit amount must be greater than zero",
                400,
                "BAD_REQUEST"
            );
        }

        const referenceId = params.referenceId?.trim() || null;

        try {
            return await prisma.$transaction(async (tx) => {
                const user = await tx.user.findUnique({
                    where: { id: params.userId },
                    select: { id: true, coinBalance: true },
                });

                if (!user) {
                    throw new AppError(
                        "User not found",
                        404,
                        "RESOURCE_NOT_FOUND"
                    );
                }

                const newBalance = user.coinBalance + params.amount;

                const updatedUser = await tx.user.update({
                    where: { id: params.userId },
                    data: { coinBalance: newBalance },
                    select: { coinBalance: true },
                });

                const transaction = await tx.coinTransaction.create({
                    data: {
                        userId: params.userId,
                        amount: params.amount,
                        balanceAfter: newBalance,
                        type: params.type,
                        description: params.description,
                        referenceId,
                    },
                });

                return {
                    newBalance: updatedUser.coinBalance,
                    transaction,
                    idempotent: false,
                };
            });
        } catch (error) {
            if (!referenceId || !isUniqueViolation(error)) {
                throw error;
            }

            const existing = await prisma.coinTransaction.findFirst({
                where: {
                    type: params.type,
                    referenceId,
                    userId: params.userId,
                },
            });

            if (!existing) {
                throw error;
            }

            return {
                newBalance: existing.balanceAfter,
                transaction: existing,
                idempotent: true,
            };
        }
    }

    public async grantCoins(
        payload: AdminGrantCoinsSchema
    ): Promise<AdminGrantResult> {
        const result = await this.creditCoins({
            userId: payload.userId,
            amount: payload.amount,
            type: CoinTransactionType.ADMIN_GRANT,
            description: payload.reason,
            referenceId: null,
        });

        return {
            userId: payload.userId,
            grantedAmount: payload.amount,
            newBalance: result.newBalance,
        };
    }

    public async getWallet(
        userId: string,
        query: WalletHistoryQuerySchema
    ): Promise<WalletDto> {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { coinBalance: true },
        });

        if (!user) {
            throw new AppError("User not found", 404, "RESOURCE_NOT_FOUND");
        }

        const { transactions, nextCursor } = await this.listPage({
            userId,
            cursor: query.cursor,
            limit: query.limit,
        });

        return {
            balance: user.coinBalance,
            transactions: await this.toDtoWithContest(transactions, false),
            nextCursor,
        };
    }

    public async listTransactions(
        query: AdminCoinTransactionsQuerySchema
    ): Promise<{
        transactions: CoinTransactionDto[];
        nextCursor: string | null;
    }> {
        const { transactions, nextCursor } = await this.listPage({
            userId: query.userId,
            cursor: query.cursor,
            limit: query.limit,
        });

        return {
            transactions: await this.toDtoWithContest(transactions, true),
            nextCursor,
        };
    }

    private async toDtoWithContest(
        rows: CoinTransaction[],
        includeUserId: boolean
    ): Promise<CoinTransactionDto[]> {
        const contestIds = new Set<string>();
        for (const row of rows) {
            if (row.type !== CoinTransactionType.CONTEST_REWARD) continue;
            const match = /^contest:([^:]+):entry:/.exec(row.referenceId ?? "");
            if (match?.[1]) contestIds.add(match[1]);
        }

        const titles = new Map<string, string>();
        if (contestIds.size > 0) {
            const contests = await prisma.contest.findMany({
                where: { id: { in: [...contestIds] } },
                select: { id: true, title: true },
            });
            for (const contest of contests) {
                titles.set(contest.id, contest.title);
            }
        }

        const usernames = new Map<string, string>();
        if (includeUserId) {
            const userIds = [
                ...new Set(
                    rows
                        .map((row) => row.userId)
                        .filter((id): id is string => Boolean(id))
                ),
            ];
            if (userIds.length > 0) {
                const users = await prisma.user.findMany({
                    where: { id: { in: userIds } },
                    select: { id: true, username: true },
                });
                for (const user of users) {
                    usernames.set(user.id, user.username);
                }
            }
        }

        return rows.map((row) => {
            const base = toTransactionDto(row, includeUserId);
            const username =
                includeUserId && row.userId
                    ? usernames.get(row.userId)
                    : undefined;
            if (row.type !== CoinTransactionType.CONTEST_REWARD) {
                return {
                    ...base,
                    ...(username ? { username } : {}),
                };
            }

            const refMatch = /^contest:([^:]+):entry:/.exec(
                row.referenceId ?? ""
            );
            const contestId = refMatch?.[1];
            const placeMatch = /\(place (\d+)\)/.exec(row.description);
            const place = placeMatch ? Number(placeMatch[1]) : null;
            const contestTitle = contestId
                ? titles.get(contestId)
                : undefined;

            return {
                ...base,
                ...(username ? { username } : {}),
                ...(contestTitle ? { contestTitle } : {}),
                ...(place ? { place } : {}),
            };
        });
    }

    private async listPage(params: {
        userId?: string;
        cursor?: string;
        limit: number;
    }): Promise<{
        transactions: CoinTransaction[];
        nextCursor: string | null;
    }> {
        let cursorCreatedAt: Date | undefined;

        if (params.cursor) {
            const cursorRow = await prisma.coinTransaction.findFirst({
                where: {
                    id: params.cursor,
                    ...(params.userId ? { userId: params.userId } : {}),
                },
                select: { createdAt: true },
            });

            if (!cursorRow) {
                throw new AppError("Invalid cursor", 400, "BAD_REQUEST");
            }

            cursorCreatedAt = cursorRow.createdAt;
        }

        const rows = await prisma.coinTransaction.findMany({
            where: {
                ...(params.userId ? { userId: params.userId } : {}),
                ...(cursorCreatedAt
                    ? { createdAt: { lt: cursorCreatedAt } }
                    : {}),
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: params.limit + 1,
        });

        const hasNext = rows.length > params.limit;
        const transactions = hasNext ? rows.slice(0, params.limit) : rows;
        const nextCursor = hasNext
            ? transactions[transactions.length - 1]?.id ?? null
            : null;

        return { transactions, nextCursor };
    }
}

export const walletService = new WalletService();
