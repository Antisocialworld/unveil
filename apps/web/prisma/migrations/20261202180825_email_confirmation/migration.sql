-- AlterTable
ALTER TABLE "PasswordReset" ADD COLUMN     "purpose" TEXT NOT NULL DEFAULT 'password_reset';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailConfirmedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "PasswordReset_userId_purpose_idx" ON "PasswordReset"("userId", "purpose");
