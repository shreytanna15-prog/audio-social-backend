import { z } from "@/server/lib/zod";

export const LYRICS_LINE_TEXT_MAX = 200;
export const LYRICS_LINES_MAX = 300;

export const trackLyricsLineSchema = z.object({
    text: z
        .string()
        .trim()
        .min(1, "Line text is required")
        .max(
            LYRICS_LINE_TEXT_MAX,
            `Line must be at most ${LYRICS_LINE_TEXT_MAX} characters`
        ),
    timeMs: z.number().int().min(0).nullable(),
});

export const putTrackLyricsBodySchema = z
    .object({
        lines: z
            .array(trackLyricsLineSchema)
            .max(
                LYRICS_LINES_MAX,
                `At most ${LYRICS_LINES_MAX} lyric lines allowed`
            ),
    })
    .openapi("PutTrackLyricsBody");

export type PutTrackLyricsBodySchema = z.infer<typeof putTrackLyricsBodySchema>;
export type TrackLyricsLineSchema = z.infer<typeof trackLyricsLineSchema>;
