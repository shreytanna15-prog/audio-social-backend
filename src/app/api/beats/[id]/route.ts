import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAuth } from "@/server/middlewares/with-auth";
import { parsePathUuid } from "@/server/lib/parse-path-uuid";
import { beatService } from "@/server/modules/beat/beat.service";

export const GET = route()
    .use(withAuth)
    .handle(async (req) => {
        const beatId = parsePathUuid(req.nextUrl.pathname, "beat ID");
        const data = await beatService.getMobileDetail(beatId);

        return NextResponse.json({
            success: true,
            message: "Beat fetched successfully",
            data,
        });
    });
