-- CreateIndex
CREATE INDEX "Booking_roomTypeId_idx" ON "Booking"("roomTypeId");

-- CreateIndex
CREATE INDEX "RoomBlock_roomTypeId_idx" ON "RoomBlock"("roomTypeId");

-- Add CHECK constraints for reservation check-in and check-out dates
ALTER TABLE "Booking" ADD CONSTRAINT "booking_check_in_out_check" CHECK ("checkIn" < "checkOut");
ALTER TABLE "RoomBlock" ADD CONSTRAINT "room_block_check_in_out_check" CHECK ("checkIn" < "checkOut");
