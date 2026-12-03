import { prisma } from "@/server/config/prisma";
import { User } from "@/generated/prisma/client";
import { userService } from "@/server/modules/user/user.service";
import { LoginSchema, SignupSchema } from "@/server/modules/auth/auth.validator";
import { env } from "@/server/config/env";

import { comparePassword, generatePasswordHash } from "@/server/lib/password";
import { generateJwtToken, verifyJwtToken } from "@/server/lib/jwt";
import { AppError } from "@/server/utils/global-error";
import { AUTH_CONFIG } from "@/server/constants/auth.config";

export type UserResponse = Omit<User, "password">;
type Tokens = { accessToken: string; refreshToken: string };
type AuthResponse = {
    user: UserResponse;
    tokens: Tokens;
};

function normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
}

class AuthService {
    public async login(payload: LoginSchema): Promise<AuthResponse> {
        const email = normalizeEmail(payload.email);
        await this.assertLoginNotLocked(email);

        const user = await userService.findByEmail(email);

        if (!user) {
            await this.recordFailedLogin(email);
            throw new AppError("Invalid credentials", 401, "UNAUTHORIZED");
        }

        const isPasswordValid = await comparePassword(
            payload.password,
            user.password
        );

        if (!isPasswordValid) {
            await this.recordFailedLogin(email);
            throw new AppError("Invalid credentials", 401, "UNAUTHORIZED");
        }

        await prisma.loginThrottle.deleteMany({ where: { email } });

        const { password, ...userResponse } = user;
        const tokens = await this.generateTokens(user.id);

        return { user: userResponse, tokens };
    }

    public async signup(payload: SignupSchema): Promise<AuthResponse> {
        const email = payload.email.trim().toLowerCase();
        const existingByEmail = await userService.findByEmail(email);

        if (existingByEmail) {
            throw new AppError("Email is already registered", 400, "BAD_REQUEST");
        }

        const existingByUsername = await userService.findByUsername(payload.username);

        if (existingByUsername) {
            throw new AppError("Username is already taken", 400, "BAD_REQUEST");
        }

        const passwordHash = await generatePasswordHash(payload.password);

        const user = await prisma.user.create({
            data: {
                email,
                username: payload.username,
                password: passwordHash,
                name: payload.name,
            },
        });

        const { password, ...userResponse } = user;
        const tokens = await this.generateTokens(user.id);

        return { user: userResponse, tokens };
    }

    public async refresh(refreshToken: string): Promise<Tokens> {
        const decoded = verifyJwtToken(refreshToken, env.JWT_REFRESH_SECRET);

        if (!decoded?.sub) {
            throw new AppError("Invalid or expired token", 401, "UNAUTHORIZED");
        }

        const user = await userService.findById(decoded.sub);

        const tokens = await this.generateTokens(user.id);

        return { ...tokens };
    }

    public async checkUsernameAvailable(
        username: string
    ): Promise<{ username: string; available: boolean }> {
        const existing = await userService.findByUsername(username);
        return { username, available: !existing };
    }

    private async assertLoginNotLocked(email: string): Promise<void> {
        const row = await prisma.loginThrottle.findUnique({ where: { email } });
        if (!row?.lockedUntil) {
            return;
        }
        if (row.lockedUntil.getTime() > Date.now()) {
            throw new AppError(
                "Too many failed login attempts. Try again later.",
                429,
                "LOGIN_LOCKED"
            );
        }
        await prisma.loginThrottle.delete({ where: { email } });
    }

    private async recordFailedLogin(email: string): Promise<void> {
        const { maxAttempts, lockMs } = AUTH_CONFIG.loginThrottle;
        const existing = await prisma.loginThrottle.findUnique({
            where: { email },
        });

        if (!existing) {
            await prisma.loginThrottle.create({
                data: { email, attempts: 1 },
            });
            return;
        }

        const attempts = existing.attempts + 1;
        if (attempts >= maxAttempts) {
            await prisma.loginThrottle.update({
                where: { email },
                data: {
                    attempts,
                    lockedUntil: new Date(Date.now() + lockMs),
                },
            });
            throw new AppError(
                "Too many failed login attempts. Try again later.",
                429,
                "LOGIN_LOCKED"
            );
        }

        await prisma.loginThrottle.update({
            where: { email },
            data: { attempts },
        });
    }

    private async generateTokens(userId: string): Promise<Tokens> {
        const accessToken = generateJwtToken(
            {
                sub: userId,
            },
            env.JWT_ACCESS_SECRET,
            AUTH_CONFIG.jwtExpiry.accessToken
        );

        const refreshToken = generateJwtToken(
            {
                sub: userId,
            },
            env.JWT_REFRESH_SECRET,
            AUTH_CONFIG.jwtExpiry.refreshToken
        );

        return { accessToken, refreshToken };
    }
}

export const authService = new AuthService();
