import "server-only";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env";

const globalForPrisma = globalThis as {
    prisma?: PrismaClient;
    pgPool?: Pool;
};

// Share one Pool across Turbopack HMR. `new PrismaPg({ connectionString })` on
// every module reload leaked pools into Supabase pgbouncer and starved queries.
const pgPool =
    globalForPrisma.pgPool ??
    new Pool({
        connectionString: env.DATABASE_URL,
        max: 5,
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 20_000,
        keepAlive: true,
    });

pgPool.on("error", (error) => {
    console.error("[pg pool]", error.message);
});

const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({
        adapter: new PrismaPg(pgPool),
        log:
            env.NODE_ENV === "development"
                ? ["query", "error", "warn"]
                : ["error"],
    });

if (env.NODE_ENV !== "production") {
    globalForPrisma.pgPool = pgPool;
    globalForPrisma.prisma = prisma;
}

export { prisma };
