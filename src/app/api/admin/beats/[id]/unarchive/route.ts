import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAdminAuth } from "@/server/middlewares/with-admin-auth";
import { parsePathUuid } from "@/server/lib/parse-path-uuid";
import { beatService } from "@/server/modules/beat/beat.service";

export const POST = route()
    .use(withAdminAuth)
    .handle(async (req) => {
        const beatId = parsePathUuid(req.nextUrl.pathname, "beat ID", 1);
        const data = await beatService.unarchiveBeat(beatId);

        return NextResponse.json({
            success: true,
            message: "Beat unarchived successfully",
            data,
        });
    });
