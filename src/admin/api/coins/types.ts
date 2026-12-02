export type CoinTransactionType = "CONTEST_REWARD" | "ADMIN_GRANT";

export type AdminCoinTransaction = {
    id: string;
    amount: number;
    balanceAfter: number;
    type: CoinTransactionType;
    description: string;
    referenceId: string | null;
    createdAt: string;
    userId?: string;
    username?: string;
    contestTitle?: string;
    place?: number;
};

export type AdminCoinTransactionsData = {
    transactions: AdminCoinTransaction[];
    nextCursor: string | null;
};

export type AdminCoinTransactionsParams = {
    limit?: number;
    cursor?: string;
    userId?: string;
};

export type AdminGrantCoinsBody = {
    userId: string;
    amount: number;
    reason: string;
};

export type AdminGrantCoinsResult = {
    userId: string;
    grantedAmount: number;
    newBalance: number;
};