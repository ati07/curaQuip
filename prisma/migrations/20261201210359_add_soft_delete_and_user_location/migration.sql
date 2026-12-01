-- DropIndex
DROP INDEX "Customer_email_key";

-- AlterTable
ALTER TABLE "CallbackRequest" ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Rental" ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "RepairRequest" ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "location" TEXT;

-- CreateIndex
CREATE INDEX "CallbackRequest_isDeleted_idx" ON "CallbackRequest"("isDeleted");

-- CreateIndex
CREATE INDEX "Customer_isDeleted_idx" ON "Customer"("isDeleted");

-- CreateIndex
CREATE INDEX "Order_isDeleted_idx" ON "Order"("isDeleted");

-- CreateIndex
CREATE INDEX "Rental_isDeleted_idx" ON "Rental"("isDeleted");

-- CreateIndex
CREATE INDEX "RepairRequest_isDeleted_idx" ON "RepairRequest"("isDeleted");

-- CreateIndex
CREATE INDEX "User_isDeleted_idx" ON "User"("isDeleted");
