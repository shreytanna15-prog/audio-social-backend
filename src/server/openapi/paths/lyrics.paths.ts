import { z } from "@/server/lib/zod";
import {
    bearerSecurity,
    registry,
    standardErrorResponses,
} from "@/server/openapi/registry";
import {
    deleteTrackLyricsSuccessResponseSchema,
    trackIdParamSchema,
    trackLyricsSuccessResponseSchema,
} from "@/server/openapi/schemas";
import { putTrackLyricsBodySchema } from "@/server/modules/lyrics/lyrics.validator";

const trackIdParamsSchema = z.object({
    id: trackIdParamSchema,
});

registry.registerPath({
    method: "get",
    path: "/api/tracks/{id}/lyrics",
    tags: ["Lyrics"],
    summary: "Get track lyrics",
    description:
        "PUBLISHED tracks: any authenticated user. DRAFT: owner only. Missing lyrics return 404.",
    security: [...bearerSecurity],
    request: {
        params: trackIdParamsSchema,
    },
    responses: {
        200: {
            description: "Lyrics fetched successfully",
            content: {
                "application/json": {
                    schema: trackLyricsSuccessResponseSchema,
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "put",
    path: "/api/tracks/{id}/lyrics",
    tags: ["Lyrics"],
    summary: "Upsert track lyrics",
    description:
        "Owner only while DRAFT. Published tracks must be unpublished first. Replaces the full lines array.",
    security: [...bearerSecurity],
    request: {
        params: trackIdParamsSchema,
        body: {
            required: true,
            content: {
                "application/json": { schema: putTrackLyricsBodySchema },
            },
        },
    },
    responses: {
        200: {
            description: "Lyrics saved successfully",
            content: {
                "application/json": {
                    schema: trackLyricsSuccessResponseSchema,
                },
            },
        },
        ...standardErrorResponses,
    },
});

registry.registerPath({
    method: "delete",
    path: "/api/tracks/{id}/lyrics",
    tags: ["Lyrics"],
    summary: "Delete track lyrics",
    description: "Owner only while DRAFT. Removes the TrackLyrics row.",
    security: [...bearerSecurity],
    request: {
        params: trackIdParamsSchema,
    },
    responses: {
        200: {
            description: "Lyrics deleted successfully",
            content: {
                "application/json": {
                    schema: deleteTrackLyricsSuccessResponseSchema,
                },
            },
        },
        ...standardErrorResponses,
    },
});
