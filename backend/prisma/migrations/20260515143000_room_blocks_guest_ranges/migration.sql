-- CreateEnum
CREATE TYPE "RoomBlockStatus" AS ENUM ('ACTIVE', 'RELEASED');

-- AlterTable
ALTER TABLE "RoomType" ADD COLUMN "minGuests" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "RoomBlock" (
    "id" SERIAL NOT NULL,
    "roomTypeId" TEXT NOT NULL,
    "checkIn" TIMESTAMP(3) NOT NULL,
    "checkOut" TIMESTAMP(3) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reason" TEXT NOT NULL DEFAULT 'Maintenance',
    "status" "RoomBlockStatus" NOT NULL DEFAULT 'ACTIVE',
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoomBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RoomBlock_roomTypeId_checkIn_checkOut_status_idx" ON "RoomBlock"("roomTypeId", "checkIn", "checkOut", "status");

-- CreateIndex
CREATE INDEX "RoomBlock_createdAt_idx" ON "RoomBlock"("createdAt");

-- AddForeignKey
ALTER TABLE "RoomBlock" ADD CONSTRAINT "RoomBlock_roomTypeId_fkey" FOREIGN KEY ("roomTypeId") REFERENCES "RoomType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
