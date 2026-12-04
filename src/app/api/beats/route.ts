import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAuth } from "@/server/middlewares/with-auth";
import { validateQuery } from "@/server/middlewares/validate";
import { beatService } from "@/server/modules/beat/beat.service";
import {
    mobileListBeatsQuerySchema,
    type MobileListBeatsQuerySchema,
} from "@/server/modules/beat/beat.validator";

export const GET = route()
    .use(withAuth)
    .use(validateQuery(mobileListBeatsQuerySchema))
    .handle(async (req) => {
        const query = req.localsQuery as MobileListBeatsQuerySchema;
        const data = await beatService.listMobile(query);

        return NextResponse.json({
            success: true,
            message: "Beats fetched successfully",
            data,
        });
    });
