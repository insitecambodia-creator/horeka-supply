-- AlterTable
ALTER TABLE "Supplier" ADD COLUMN     "leadsAccessToken" TEXT;

-- CreateTable
CREATE TABLE "Restaurant" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "businessStatus" TEXT NOT NULL DEFAULT 'unknown',
    "verificationStatus" TEXT NOT NULL DEFAULT 'pending',
    "publicationStatus" TEXT NOT NULL DEFAULT 'draft',
    "cuisine" TEXT[],
    "restaurantType" TEXT[],
    "province" TEXT,
    "city" TEXT,
    "neighborhood" TEXT,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "facebook" TEXT,
    "instagram" TEXT,
    "telegram" TEXT,
    "whatsapp" TEXT,
    "googlePlaceId" TEXT,
    "googleMapsUrl" TEXT,
    "tripadvisorUrl" TEXT,
    "description" TEXT,
    "openingHours" TEXT,
    "priceRange" TEXT,
    "averageSpendUsd" DOUBLE PRECISION,
    "menuUrl" TEXT,
    "bookingUrl" TEXT,
    "services" TEXT[],
    "amenities" TEXT[],
    "dietaryOptions" TEXT[],
    "paymentMethods" TEXT[],
    "seatingCapacity" INTEGER,
    "logoUrl" TEXT,
    "coverImageUrl" TEXT,
    "galleryUrls" TEXT[],
    "imageRights" TEXT,
    "listingTier" TEXT NOT NULL DEFAULT 'basic',
    "claimStatus" TEXT NOT NULL DEFAULT 'unclaimed',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sourceUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastVerifiedAt" TIMESTAMP(3),

    CONSTRAINT "Restaurant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Restaurant_restaurantId_key" ON "Restaurant"("restaurantId");

-- CreateIndex
CREATE UNIQUE INDEX "Restaurant_slug_key" ON "Restaurant"("slug");

-- CreateIndex
CREATE INDEX "Restaurant_publicationStatus_idx" ON "Restaurant"("publicationStatus");

-- CreateIndex
CREATE INDEX "Restaurant_city_idx" ON "Restaurant"("city");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_leadsAccessToken_key" ON "Supplier"("leadsAccessToken");
