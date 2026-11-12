CREATE TABLE "MarqueeItem" (
    "id"        TEXT    NOT NULL,
    "isActive"  BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "data"      JSONB   NOT NULL,
    CONSTRAINT "MarqueeItem_pkey" PRIMARY KEY ("id")
);
