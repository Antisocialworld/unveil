-- CreateTable
CREATE TABLE "CheckRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "number" TEXT,
    "barcode" TEXT,
    "productName" TEXT,
    "label" TEXT NOT NULL,
    "sourceName" TEXT,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CheckRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeletedAccount" (
    "id" TEXT NOT NULL,
    "formerUserId" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "purgeAfter" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeletedAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CheckRecord_userId_checkedAt_idx" ON "CheckRecord"("userId", "checkedAt" DESC);

-- CreateIndex
CREATE INDEX "DeletedAccount_purgeAfter_idx" ON "DeletedAccount"("purgeAfter");

-- AddForeignKey
ALTER TABLE "CheckRecord" ADD CONSTRAINT "CheckRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
