-- This is an empty migration.

CREATE UNIQUE INDEX unique_active_rental_per_vehicle
ON "Rental" ("vehicleId") WHERE status = 'ACTIVE';