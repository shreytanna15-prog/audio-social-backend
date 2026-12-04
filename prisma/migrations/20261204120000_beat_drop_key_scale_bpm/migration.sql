-- AlterTable
ALTER TABLE "Beat" DROP COLUMN "musicalKey",
DROP COLUMN "scale",
DROP COLUMN "bpm";

-- DropEnum
DROP TYPE "BeatScale";
