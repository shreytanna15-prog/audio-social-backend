"use client";

import { useQuery } from "@tanstack/react-query";
import { listAdminCoinTransactions } from "@/admin/api/coins/api";
import { QUERY_REGISTRY } from "@/admin/api/registry";
import type { QueryOptions } from "@/admin/api/types";
import type {
    AdminCoinTransactionsData,
    AdminCoinTransactionsParams,
} from "@/admin/api/coins/types";

export function useAdminCoinTransactions(
    params: AdminCoinTransactionsParams = {},
    options?: QueryOptions<AdminCoinTransactionsData>
) {
    return useQuery({
        queryKey: QUERY_REGISTRY.coins.transactions(params),
        queryFn: () => listAdminCoinTransactions(params),
        ...options,
    });
}