import { NextResponse } from "next/server";
import { route } from "@/server/utils/route";
import { validateQuery } from "@/server/middlewares/validate";
import { authService } from "@/server/modules/auth/auth.service";
import {
    publicUsernameAvailabilityQuerySchema,
    type PublicUsernameAvailabilityQuerySchema,
} from "@/server/modules/auth/auth.validator";

export const GET = route()
    .use(validateQuery(publicUsernameAvailabilityQuerySchema))
    .handle(async (req) => {
        const query = req.localsQuery as PublicUsernameAvailabilityQuerySchema;
        const data = await authService.checkUsernameAvailable(query.username);

        return NextResponse.json({
            success: true,
            message: "Username availability checked",
            data,
        });
    });
