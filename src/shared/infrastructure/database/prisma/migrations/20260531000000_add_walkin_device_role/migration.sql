-- Add WalkinDeviceRole enum and role column to walkin_devices.
-- Existing rows default to 'kiosk' (the original public iPad role).

-- CreateEnum
CREATE TYPE "enum_walkin_device_role" AS ENUM ('kiosk', 'staff');

-- AlterTable
ALTER TABLE "walkin_devices"
    ADD COLUMN "role" "enum_walkin_device_role" NOT NULL DEFAULT 'kiosk';
