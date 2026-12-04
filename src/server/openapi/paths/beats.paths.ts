import { z } from "@/server/lib/zod";
import {
    bearerSecurity,
    registry,
    standardErrorResponses,
    successResponseSchema,
} from "@/server/openapi/registry";
import {
    adminListBeatsQuerySchema,
    beatAudioCompleteSchema,
    beatAudioUploadUrlSchema,
    beatCoverCompleteSchema,
    beatCoverUploadUrlSchema,
    createBeatSchema,
    mobileListBeatsQuerySchema,
    patchBeatSchema,
} from "@/server/modules/beat/beat.validator";

const beatAdminSchema = z
    .object({
        id: z.uuid(),
        title: z.string(),
        genres: z.array(z.string()),
        audioPath: z.string().nullable(),
        coverPath: z.string().nullable(),
        audioUrl: z.string().nullable(),
        coverUrl: z.string().nullable(),
        durationSec: z.number().int(),
        previewStartMs: z.number().int(),
        previewDurationMs: z.number().int(),
        status: z.enum(["ACTIVE", "ARCHIVED"]),
        createdAt: z.iso.datetime(),
        updatedAt: z.iso.datetime(),
    })
    .openapi("BeatAdmin");

const beatAdminListSchema = z
    .object({
        items: z.array(beatAdminSchema),
        page: z.number().int(),
        pageSize: z.number().int(),
        total: z.number().int(),
    })
    .openapi("BeatAdminList");

const beatMobileSchema = z
    .object({
        id: z.uuid(),
        title: z.string(),
        genres: z.array(z.string()),
        coverUrl: z.string().nullable(),
        durationSec: z.number().int(),
        previewStartMs: z.number().int(),
        previewDurationMs: z.number().int(),
    })
    .openapi("BeatMobile");

const beatMobileListSchema = z
    .object({
        items: z.array(beatMobileSchema),
        page: z.number().int(),
        pageSize: z.number().int(),
        total: z.number().int(),
    })
    .openapi("BeatMobileList");

const beatMobileDetailSchema = beatMobileSchema
    .extend({
        audioUrl: z.string(),
    })
    .openapi("BeatMobileDetail");

const signedUploadSchema = z
    .object({
        path: z.string(),
        signedUrl: z.string(),
        token: z.string().optional(),
    })
    .openapi("BeatSignedUpload");

registry.registerPath({
    method: "get",
    path: "/api/admin/beats",
    tags: ["Admin Beats"],
    summary: "List beats (admin)",
    security: bearerSecurity,
    request: { query: adminListBeatsQuerySchema },
    responses: {
        200: {
            description: "Beats fetched successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminListSchema,
                        "AdminBeatsListSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "post",
    path: "/api/admin/beats",
    tags: ["Admin Beats"],
    summary: "Create beat",
    security: bearerSecurity,
    request: {
        body: {
            content: { "application/json": { schema: createBeatSchema } },
        },
    },
    responses: {
        201: {
            description: "Beat created successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminSchema,
                        "AdminBeatCreateSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "get",
    path: "/api/admin/beats/{id}",
    tags: ["Admin Beats"],
    summary: "Get beat (admin)",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
    },
    responses: {
        200: {
            description: "Beat fetched successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminSchema,
                        "AdminBeatDetailSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "patch",
    path: "/api/admin/beats/{id}",
    tags: ["Admin Beats"],
    summary: "Update beat",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
        body: {
            content: { "application/json": { schema: patchBeatSchema } },
        },
    },
    responses: {
        200: {
            description: "Beat updated successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminSchema,
                        "AdminBeatPatchSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "delete",
    path: "/api/admin/beats/{id}",
    tags: ["Admin Beats"],
    summary: "Hard delete beat",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
    },
    responses: {
        200: {
            description: "Beat deleted successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        z.object({ id: z.uuid() }),
                        "AdminBeatDeleteSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "post",
    path: "/api/admin/beats/{id}/archive",
    tags: ["Admin Beats"],
    summary: "Archive beat",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
    },
    responses: {
        200: {
            description: "Beat archived successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminSchema,
                        "AdminBeatArchiveSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "post",
    path: "/api/admin/beats/{id}/unarchive",
    tags: ["Admin Beats"],
    summary: "Unarchive beat",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
    },
    responses: {
        200: {
            description: "Beat unarchived successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminSchema,
                        "AdminBeatUnarchiveSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "post",
    path: "/api/admin/beats/{id}/audio/upload-url",
    tags: ["Admin Beats"],
    summary: "Create beat audio upload URL",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
        body: {
            content: {
                "application/json": { schema: beatAudioUploadUrlSchema },
            },
        },
    },
    responses: {
        200: {
            description: "Beat audio upload URL created",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        signedUploadSchema,
                        "AdminBeatAudioUploadUrlSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "post",
    path: "/api/admin/beats/{id}/audio/complete",
    tags: ["Admin Beats"],
    summary: "Complete beat audio upload",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
        body: {
            content: {
                "application/json": { schema: beatAudioCompleteSchema },
            },
        },
    },
    responses: {
        200: {
            description: "Beat audio upload completed",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminSchema,
                        "AdminBeatAudioCompleteSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "post",
    path: "/api/admin/beats/{id}/cover/upload-url",
    tags: ["Admin Beats"],
    summary: "Create beat cover upload URL",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
        body: {
            content: {
                "application/json": { schema: beatCoverUploadUrlSchema },
            },
        },
    },
    responses: {
        200: {
            description: "Beat cover upload URL created",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        signedUploadSchema,
                        "AdminBeatCoverUploadUrlSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "post",
    path: "/api/admin/beats/{id}/cover/complete",
    tags: ["Admin Beats"],
    summary: "Complete beat cover upload",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
        body: {
            content: {
                "application/json": { schema: beatCoverCompleteSchema },
            },
        },
    },
    responses: {
        200: {
            description: "Beat cover upload completed",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatAdminSchema,
                        "AdminBeatCoverCompleteSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "get",
    path: "/api/beats",
    tags: ["Beats"],
    summary: "List active catalog beats",
    security: bearerSecurity,
    request: { query: mobileListBeatsQuerySchema },
    responses: {
        200: {
            description: "Beats fetched successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatMobileListSchema,
                        "BeatsListSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "get",
    path: "/api/beats/{id}",
    tags: ["Beats"],
    summary: "Get active catalog beat with download URL",
    security: bearerSecurity,
    request: {
        params: z.object({ id: z.uuid() }),
    },
    responses: {
        200: {
            description: "Beat fetched successfully",
            content: {
                "application/json": {
                    schema: successResponseSchema(
                        beatMobileDetailSchema,
                        "BeatDetailSuccess"
                    ),
                },
            },
        },
        ...standardErrorResponses,
    },
});
