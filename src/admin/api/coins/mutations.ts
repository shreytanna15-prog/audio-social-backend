"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { grantAdminCoins } from "@/admin/api/coins/api";
import { MUTATION_REGISTRY, QUERY_REGISTRY } from "@/admin/api/registry";
import type { MutationOptions } from "@/admin/api/types";
import type {
    AdminGrantCoinsBody,
    AdminGrantCoinsResult,
} from "@/admin/api/coins/types";

export function useGrantAdminCoins(
    options?: MutationOptions<AdminGrantCoinsResult, AdminGrantCoinsBody>
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: MUTATION_REGISTRY.coins.grant,
        mutationFn: grantAdminCoins,
        ...options,
        onSuccess: async (data, variables, onMutateResult, context) => {
            await queryClient.invalidateQueries({
                queryKey: ["admin", "coins"],
            });
            toast.success(
                `Granted ${data.grantedAmount} coins (new balance ${data.newBalance})`
            );
            await options?.onSuccess?.(data, variables, onMutateResult, context);
        },
        onError: (error, variables, onMutateResult, context) => {
            toast.error(error.message);
            options?.onError?.(error, variables, onMutateResult, context);
        },
    });
}