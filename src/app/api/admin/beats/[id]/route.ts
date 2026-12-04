import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAdminAuth } from "@/server/middlewares/with-admin-auth";
import { validateBody } from "@/server/middlewares/validate";
import { parsePathUuid } from "@/server/lib/parse-path-uuid";
import { beatService } from "@/server/modules/beat/beat.service";
import {
    patchBeatSchema,
    type PatchBeatSchema,
} from "@/server/modules/beat/beat.validator";

export const GET = route()
    .use(withAdminAuth)
    .handle(async (req) => {
        const beatId = parsePathUuid(req.nextUrl.pathname, "beat ID");
        const data = await beatService.getAdminDetail(beatId);

        return NextResponse.json({
            success: true,
            message: "Beat fetched successfully",
            data,
        });
    });

export const PATCH = route()
    .use(withAdminAuth)
    .use(validateBody(patchBeatSchema))
    .handle(async (req) => {
        const beatId = parsePathUuid(req.nextUrl.pathname, "beat ID");
        const body = req.body as PatchBeatSchema;
        const data = await beatService.patchBeat(beatId, body);

        return NextResponse.json({
            success: true,
            message: "Beat updated successfully",
            data,
        });
    });

export const DELETE = route()
    .use(withAdminAuth)
    .handle(async (req) => {
        const beatId = parsePathUuid(req.nextUrl.pathname, "beat ID");
        const data = await beatService.deleteBeat(beatId);

        return NextResponse.json({
            success: true,
            message: "Beat deleted successfully",
            data,
        });
    });
