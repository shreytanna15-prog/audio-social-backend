"use client";

import { useQuery } from "@tanstack/react-query";
import { getAdminBeat, listAdminBeats } from "@/admin/api/beats/api";
import { QUERY_REGISTRY } from "@/admin/api/registry";
import type { QueryOptions } from "@/admin/api/types";
import type {
    BeatAdmin,
    BeatsListParams,
    BeatsListResponse,
} from "@/admin/api/beats/types";

export function useAdminBeats(
    params: BeatsListParams = {},
    options?: QueryOptions<BeatsListResponse>
) {
    return useQuery({
        queryKey: QUERY_REGISTRY.beats.list(params),
        queryFn: () => listAdminBeats(params),
        ...options,
    });
}

export function useAdminBeat(
    id: string,
    options?: QueryOptions<BeatAdmin>
) {
    return useQuery({
        queryKey: QUERY_REGISTRY.beats.detail(id),
        queryFn: () => getAdminBeat(id),
        enabled: Boolean(id),
        ...options,
    });
}
