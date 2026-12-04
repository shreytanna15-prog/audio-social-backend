import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAdminAuth } from "@/server/middlewares/with-admin-auth";
import { validateBody } from "@/server/middlewares/validate";
import { parsePathUuid } from "@/server/lib/parse-path-uuid";
import { beatService } from "@/server/modules/beat/beat.service";
import {
    beatAudioUploadUrlSchema,
    type BeatAudioUploadUrlSchema,
} from "@/server/modules/beat/beat.validator";

export const POST = route()
    .use(withAdminAuth)
    .use(validateBody(beatAudioUploadUrlSchema))
    .handle(async (req) => {
        const beatId = parsePathUuid(req.nextUrl.pathname, "beat ID", 2);
        const body = req.body as BeatAudioUploadUrlSchema;
        const data = await beatService.createAudioUploadUrl(beatId, body);

        return NextResponse.json({
            success: true,
            message: "Beat audio upload URL created",
            data,
        });
    });
