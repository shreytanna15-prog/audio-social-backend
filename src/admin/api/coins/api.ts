import { adminRequest } from "@/admin/api/client";
import type {
    AdminCoinTransactionsData,
    AdminCoinTransactionsParams,
    AdminGrantCoinsBody,
    AdminGrantCoinsResult,
} from "@/admin/api/coins/types";

function toQuery(params: AdminCoinTransactionsParams = {}) {
    const search = new URLSearchParams();
    if (params.limit !== undefined) search.set("limit", String(params.limit));
    if (params.cursor) search.set("cursor", params.cursor);
    if (params.userId) search.set("userId", params.userId);
    const qs = search.toString();
    return qs ? `?${qs}` : "";
}

export function listAdminCoinTransactions(params: AdminCoinTransactionsParams = {}) {
    return adminRequest<AdminCoinTransactionsData>(
        `/api/admin/coins/transactions${toQuery(params)}`
    );
}

export function grantAdminCoins(body: AdminGrantCoinsBody) {
    return adminRequest<AdminGrantCoinsResult>("/api/admin/coins/grant", {
        method: "POST",
        body,
    });
}