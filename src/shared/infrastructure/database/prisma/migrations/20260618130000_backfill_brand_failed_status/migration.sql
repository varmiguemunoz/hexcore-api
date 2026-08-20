UPDATE "comm_a2p_registrations"
SET "status" = 'BRAND_FAILED'
WHERE "status" = 'PENDING_BRAND_APPROVAL' AND "brand_status" = 'FAILED';
