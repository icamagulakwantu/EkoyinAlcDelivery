-- Tracking links (founder approved 30 Nov 2026): which poster, flyer or advert brought an order.
-- One optional column on "Order" (empty for every existing order) and one new table that counts
-- link visits per day (no names, numbers or locations). Nothing existing is changed or deleted.
-- Row level security is applied by scripts/ensure-schema.js.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "source" TEXT;

CREATE TABLE IF NOT EXISTS "LinkVisit" (
  "id" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "visits" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LinkVisit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "LinkVisit_source_day_key" ON "LinkVisit"("source", "day");
