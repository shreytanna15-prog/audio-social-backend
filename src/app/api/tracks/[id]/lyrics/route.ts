import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAuth } from "@/server/middlewares/with-auth";
import { validateBody } from "@/server/middlewares/validate";
import { parsePathUuid } from "@/server/lib/parse-path-uuid";
import { lyricsService } from "@/server/modules/lyrics/lyrics.service";
import {
    putTrackLyricsBodySchema,
    type PutTrackLyricsBodySchema,
} from "@/server/modules/lyrics/lyrics.validator";
import type { User } from "@/generated/prisma/client";

export const GET = route()
    .use(withAuth)
    .handle(async (req) => {
        const user = req.user as User;
        const trackId = parsePathUuid(req.nextUrl.pathname, "track ID", 1);
        const data = await lyricsService.getLyrics(user.id, trackId);

        return NextResponse.json({
            success: true,
            message: "Lyrics fetched successfully",
            data,
        });
    });

export const PUT = route()
    .use(withAuth)
    .use(validateBody(putTrackLyricsBodySchema))
    .handle(async (req) => {
        const user = req.user as User;
        const trackId = parsePathUuid(req.nextUrl.pathname, "track ID", 1);
        const payload = req.body as PutTrackLyricsBodySchema;
        const data = await lyricsService.putLyrics(user.id, trackId, payload);

        return NextResponse.json({
            success: true,
            message: "Lyrics saved successfully",
            data,
        });
    });

export const DELETE = route()
    .use(withAuth)
    .handle(async (req) => {
        const user = req.user as User;
        const trackId = parsePathUuid(req.nextUrl.pathname, "track ID", 1);
        const data = await lyricsService.deleteLyrics(user.id, trackId);

        return NextResponse.json({
            success: true,
            message: "Lyrics deleted successfully",
            data,
        });
    });
