import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAdminAuth } from "@/server/middlewares/with-admin-auth";
import { validateBody } from "@/server/middlewares/validate";
import { parsePathUuid } from "@/server/lib/parse-path-uuid";
import { beatService } from "@/server/modules/beat/beat.service";
import {
    beatAudioCompleteSchema,
    type BeatAudioCompleteSchema,
} from "@/server/modules/beat/beat.validator";

export const POST = route()
    .use(withAdminAuth)
    .use(validateBody(beatAudioCompleteSchema))
    .handle(async (req) => {
        const beatId = parsePathUuid(req.nextUrl.pathname, "beat ID", 2);
        const body = req.body as BeatAudioCompleteSchema;
        const data = await beatService.completeAudioUpload(beatId, body);

        return NextResponse.json({
            success: true,
            message: "Beat audio upload completed",
            data,
        });
    });
