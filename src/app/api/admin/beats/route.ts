import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { withAdminAuth } from "@/server/middlewares/with-admin-auth";
import { validateBody, validateQuery } from "@/server/middlewares/validate";
import { beatService } from "@/server/modules/beat/beat.service";
import {
    adminListBeatsQuerySchema,
    createBeatSchema,
    type AdminListBeatsQuerySchema,
    type CreateBeatSchema,
} from "@/server/modules/beat/beat.validator";

export const GET = route()
    .use(withAdminAuth)
    .use(validateQuery(adminListBeatsQuerySchema))
    .handle(async (req) => {
        const query = req.localsQuery as AdminListBeatsQuerySchema;
        const data = await beatService.listAdmin(query);

        return NextResponse.json({
            success: true,
            message: "Beats fetched successfully",
            data,
        });
    });

export const POST = route()
    .use(withAdminAuth)
    .use(validateBody(createBeatSchema))
    .handle(async (req) => {
        const body = req.body as CreateBeatSchema;
        const data = await beatService.createBeat(body);

        return NextResponse.json(
            {
                success: true,
                message: "Beat created successfully",
                data,
            },
            { status: 201 }
        );
    });
