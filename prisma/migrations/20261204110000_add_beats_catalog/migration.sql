-- CreateEnum
CREATE TYPE "BeatStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "BeatScale" AS ENUM ('major', 'minor');

-- CreateTable
CREATE TABLE "Beat" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "genres" TEXT[],
    "audioPath" TEXT,
    "coverPath" TEXT,
    "durationSec" INTEGER NOT NULL DEFAULT 0,
    "musicalKey" TEXT NOT NULL,
    "scale" "BeatScale" NOT NULL,
    "bpm" INTEGER NOT NULL,
    "previewStartMs" INTEGER NOT NULL DEFAULT 0,
    "previewDurationMs" INTEGER NOT NULL DEFAULT 15000,
    "status" "BeatStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Beat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Beat_status_createdAt_idx" ON "Beat"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Beat_title_idx" ON "Beat"("title");
