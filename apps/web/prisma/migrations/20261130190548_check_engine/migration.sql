-- AlterTable
ALTER TABLE "CheckRecord" ADD COLUMN     "asOf" TIMESTAMP(3),
ADD COLUMN     "sourceId" TEXT;

-- CreateTable
CREATE TABLE "PackData" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "barcode" TEXT,
    "number" TEXT,
    "name" TEXT,
    "maker" TEXT,
    "form" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PackData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CheckCache" (
    "key" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CheckCache_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "PackData_userId_createdAt_idx" ON "PackData"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "PackData_createdAt_idx" ON "PackData"("createdAt");

-- CreateIndex
CREATE INDEX "CheckCache_sourceId_idx" ON "CheckCache"("sourceId");

-- CreateIndex
CREATE INDEX "CheckCache_expiresAt_idx" ON "CheckCache"("expiresAt");

-- AddForeignKey
ALTER TABLE "PackData" ADD CONSTRAINT "PackData_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
