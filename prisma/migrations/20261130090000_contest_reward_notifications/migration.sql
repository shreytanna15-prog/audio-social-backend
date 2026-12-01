-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'CONTEST_RESULTS_OUT';
ALTER TYPE "NotificationType" ADD VALUE 'CONTEST_WON';

-- AlterTable
ALTER TABLE "Notification" ALTER COLUMN "actorId" DROP NOT NULL;
ALTER TABLE "Notification" ADD COLUMN "contestId" UUID;
ALTER TABLE "Notification" ADD COLUMN "place" INTEGER;
ALTER TABLE "Notification" ADD COLUMN "coins" INTEGER;

-- DropForeignKey
ALTER TABLE "Notification" DROP CONSTRAINT "Notification_actorId_fkey";

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "Notification_contestId_idx" ON "Notification"("contestId");