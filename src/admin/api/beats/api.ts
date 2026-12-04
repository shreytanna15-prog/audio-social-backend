import { adminRequest } from "@/admin/api/client";
import type {
    BeatAdmin,
    BeatAudioContentType,
    BeatCoverContentType,
    BeatsListParams,
    BeatsListResponse,
    CreateBeatBody,
    PatchBeatBody,
    SignedUpload,
} from "@/admin/api/beats/types";

function toQuery(params?: BeatsListParams) {
    const search = new URLSearchParams();
    if (params?.q) search.set("q", params.q);
    if (params?.status) search.set("status", params.status);
    if (params?.page != null) search.set("page", String(params.page));
    if (params?.pageSize != null) {
        search.set("pageSize", String(params.pageSize));
    }
    const qs = search.toString();
    return qs ? `?${qs}` : "";
}

export function listAdminBeats(params: BeatsListParams = {}) {
    return adminRequest<BeatsListResponse>(
        `/api/admin/beats${toQuery(params)}`
    );
}

export function getAdminBeat(id: string) {
    return adminRequest<BeatAdmin>(`/api/admin/beats/${id}`);
}

export function createAdminBeat(body: CreateBeatBody) {
    return adminRequest<BeatAdmin>("/api/admin/beats", {
        method: "POST",
        body,
    });
}

export function patchAdminBeat(id: string, body: PatchBeatBody) {
    return adminRequest<BeatAdmin>(`/api/admin/beats/${id}`, {
        method: "PATCH",
        body,
    });
}

export function archiveAdminBeat(id: string) {
    return adminRequest<BeatAdmin>(`/api/admin/beats/${id}/archive`, {
        method: "POST",
    });
}

export function unarchiveAdminBeat(id: string) {
    return adminRequest<BeatAdmin>(`/api/admin/beats/${id}/unarchive`, {
        method: "POST",
    });
}

export function deleteAdminBeat(id: string) {
    return adminRequest<{ id: string }>(`/api/admin/beats/${id}`, {
        method: "DELETE",
    });
}

export function createBeatAudioUploadUrl(
    id: string,
    contentType: BeatAudioContentType
) {
    return adminRequest<SignedUpload>(
        `/api/admin/beats/${id}/audio/upload-url`,
        {
            method: "POST",
            body: { contentType },
        }
    );
}

export function completeBeatAudioUpload(
    id: string,
    path: string,
    durationSec: number
) {
    return adminRequest<BeatAdmin>(`/api/admin/beats/${id}/audio/complete`, {
        method: "POST",
        body: { path, durationSec },
    });
}

export function createBeatCoverUploadUrl(
    id: string,
    contentType: BeatCoverContentType
) {
    return adminRequest<SignedUpload>(
        `/api/admin/beats/${id}/cover/upload-url`,
        {
            method: "POST",
            body: { contentType },
        }
    );
}

export function completeBeatCoverUpload(id: string, path: string) {
    return adminRequest<BeatAdmin>(`/api/admin/beats/${id}/cover/complete`, {
        method: "POST",
        body: { path },
    });
}

export async function putFileToSignedUrl(
    signedUrl: string,
    file: File,
    contentType: string
) {
    const response = await fetch(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
    });
    if (!response.ok) {
        throw new Error(`Upload failed (${response.status})`);
    }
}

export async function uploadBeatAudioFile(
    id: string,
    file: File,
    durationSec: number
) {
    const contentType = file.type as BeatAudioContentType;
    const upload = await createBeatAudioUploadUrl(id, contentType);
    await putFileToSignedUrl(upload.signedUrl, file, contentType);
    return completeBeatAudioUpload(id, upload.path, durationSec);
}

export async function uploadBeatCoverFile(id: string, file: File) {
    const contentType = file.type as BeatCoverContentType;
    const upload = await createBeatCoverUploadUrl(id, contentType);
    await putFileToSignedUrl(upload.signedUrl, file, contentType);
    return completeBeatCoverUpload(id, upload.path);
}
