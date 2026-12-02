import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import {
  normalizeBusinessStatus,
  normalizeClaimStatus,
  normalizeListingTier,
  normalizePublicationStatus,
  normalizeVerificationStatus,
} from "@/lib/restaurant-status";

export const dynamic = "force-dynamic";

type RestaurantRow = {
  restaurantId?: string;
  name?: string;
  // Matches an existing restaurant by its stable slug, same reason as the
  // supplier sync endpoint — a name change doesn't change the live URL or
  // create a duplicate. Ignored for a genuinely new restaurant.
  slug?: string;
  businessStatus?: string;
  verificationStatus?: string;
  publicationStatus?: string;
  cuisine?: string | string[];
  restaurantType?: string | string[];
  province?: string;
  city?: string;
  neighborhood?: string;
  address?: string;
  latitude?: string | number;
  longitude?: string | number;
  phone?: string;
  email?: string;
  website?: string;
  facebook?: string;
  instagram?: string;
  telegram?: string;
  whatsapp?: string;
  googlePlaceId?: string;
  googleMapsUrl?: string;
  tripadvisorUrl?: string;
  description?: string;
  contactName?: string;
  openingHours?: string;
  priceRange?: string;
  averageSpendUsd?: string | number;
  menuUrl?: string;
  bookingUrl?: string;
  services?: string | string[];
  amenities?: string | string[];
  dietaryOptions?: string | string[];
  paymentMethods?: string | string[];
  seatingCapacity?: string | number;
  logoUrl?: string;
  coverImageUrl?: string;
  galleryUrls?: string | string[];
  imageRights?: string;
  listingTier?: string;
  claimStatus?: string;
  featured?: string | boolean;
  sourceUrl?: string;
  lastVerifiedAt?: string;
};

const TRUTHY = new Set(["true", "yes", "y", "1"]);

function parseBoolean(input: string | boolean | undefined): boolean {
  if (typeof input === "boolean") return input;
  if (!input) return false;
  return TRUTHY.has(input.trim().toLowerCase());
}

function splitList(input: string | string[] | undefined): string[] {
  if (!input) return [];
  const parts = Array.isArray(input) ? input : input.split("|");
  return parts.map((p) => p.trim()).filter(Boolean);
}

function parseNumber(input: string | number | undefined): number | null | undefined {
  if (input === undefined) return undefined;
  if (typeof input === "number") return input;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const n = Number(trimmed.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function parseDate(input: string | undefined): Date | null | undefined {
  if (input === undefined) return undefined;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function POST(request: NextRequest) {
  const expectedToken = process.env.ADMIN_SYNC_TOKEN;
  if (!expectedToken) {
    return NextResponse.json({ error: "ADMIN_SYNC_TOKEN is not configured on the server" }, { status: 500 });
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (token !== expectedToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const restaurants = (body as { restaurants?: unknown })?.restaurants;
  if (!Array.isArray(restaurants)) {
    return NextResponse.json({ error: "Body must be { restaurants: [...] }" }, { status: 400 });
  }

  const created: string[] = [];
  const updated: string[] = [];
  const warnings: string[] = [];

  for (const [index, raw] of restaurants.entries()) {
    const row = raw as RestaurantRow;
    const rowLabel = `Row ${index + 1}${row?.name ? ` (${row.name})` : ""}`;

    const name = row?.name?.trim();
    if (!name) {
      warnings.push(`${rowLabel}: missing name, skipped`);
      continue;
    }
    const newSlug = slugify(name);
    const lookupSlug = row.slug?.trim() || newSlug;

    const existing = await prisma.restaurant.findUnique({ where: { slug: lookupSlug } });

    const restaurantId = row.restaurantId?.trim() || existing?.restaurantId;
    if (!existing && !restaurantId) {
      warnings.push(`${rowLabel}: missing restaurantId, skipped`);
      continue;
    }

    const businessStatus = normalizeBusinessStatus(row.businessStatus);
    if (row.businessStatus && !businessStatus) {
      warnings.push(`${rowLabel}: unrecognized business_status "${row.businessStatus}", ignored`);
    }
    const verificationStatus = normalizeVerificationStatus(row.verificationStatus);
    if (row.verificationStatus && !verificationStatus) {
      warnings.push(`${rowLabel}: unrecognized verification_status "${row.verificationStatus}", ignored`);
    }
    const publicationStatus = normalizePublicationStatus(row.publicationStatus);
    if (row.publicationStatus && !publicationStatus) {
      warnings.push(`${rowLabel}: unrecognized publication_status "${row.publicationStatus}", ignored`);
    }
    const listingTier = normalizeListingTier(row.listingTier);
    if (row.listingTier && !listingTier) {
      warnings.push(`${rowLabel}: unrecognized listing_tier "${row.listingTier}", ignored`);
    }
    const claimStatus = normalizeClaimStatus(row.claimStatus);
    if (row.claimStatus && !claimStatus) {
      warnings.push(`${rowLabel}: unrecognized claim_status "${row.claimStatus}", ignored`);
    }

    const latitude = parseNumber(row.latitude);
    const longitude = parseNumber(row.longitude);
    const averageSpendUsd = parseNumber(row.averageSpendUsd);
    const seatingCapacity = parseNumber(row.seatingCapacity);
    const lastVerifiedAt = parseDate(row.lastVerifiedAt);

    const data = {
      name,
      ...(row.restaurantId !== undefined ? { restaurantId: row.restaurantId.trim() } : {}),
      ...(businessStatus ? { businessStatus } : {}),
      ...(verificationStatus ? { verificationStatus } : {}),
      ...(publicationStatus ? { publicationStatus } : {}),
      ...(row.cuisine !== undefined ? { cuisine: splitList(row.cuisine) } : {}),
      ...(row.restaurantType !== undefined ? { restaurantType: splitList(row.restaurantType) } : {}),
      province: row.province !== undefined ? row.province.trim() || null : undefined,
      city: row.city !== undefined ? row.city.trim() || null : undefined,
      neighborhood: row.neighborhood !== undefined ? row.neighborhood.trim() || null : undefined,
      address: row.address !== undefined ? row.address.trim() || null : undefined,
      ...(latitude !== undefined ? { latitude } : {}),
      ...(longitude !== undefined ? { longitude } : {}),
      phone: row.phone !== undefined ? row.phone.trim() || null : undefined,
      email: row.email !== undefined ? row.email.trim() || null : undefined,
      website: row.website !== undefined ? row.website.trim() || null : undefined,
      facebook: row.facebook !== undefined ? row.facebook.trim() || null : undefined,
      instagram: row.instagram !== undefined ? row.instagram.trim() || null : undefined,
      telegram: row.telegram !== undefined ? row.telegram.trim() || null : undefined,
      whatsapp: row.whatsapp !== undefined ? row.whatsapp.trim() || null : undefined,
      googlePlaceId: row.googlePlaceId !== undefined ? row.googlePlaceId.trim() || null : undefined,
      googleMapsUrl: row.googleMapsUrl !== undefined ? row.googleMapsUrl.trim() || null : undefined,
      tripadvisorUrl: row.tripadvisorUrl !== undefined ? row.tripadvisorUrl.trim() || null : undefined,
      description: row.description !== undefined ? row.description.trim() || null : undefined,
      contactName: row.contactName !== undefined ? row.contactName.trim() || null : undefined,
      openingHours: row.openingHours !== undefined ? row.openingHours.trim() || null : undefined,
      priceRange: row.priceRange !== undefined ? row.priceRange.trim() || null : undefined,
      ...(averageSpendUsd !== undefined ? { averageSpendUsd } : {}),
      menuUrl: row.menuUrl !== undefined ? row.menuUrl.trim() || null : undefined,
      bookingUrl: row.bookingUrl !== undefined ? row.bookingUrl.trim() || null : undefined,
      ...(row.services !== undefined ? { services: splitList(row.services) } : {}),
      ...(row.amenities !== undefined ? { amenities: splitList(row.amenities) } : {}),
      ...(row.dietaryOptions !== undefined ? { dietaryOptions: splitList(row.dietaryOptions) } : {}),
      ...(row.paymentMethods !== undefined ? { paymentMethods: splitList(row.paymentMethods) } : {}),
      ...(seatingCapacity !== undefined ? { seatingCapacity } : {}),
      logoUrl: row.logoUrl !== undefined ? row.logoUrl.trim() || null : undefined,
      coverImageUrl: row.coverImageUrl !== undefined ? row.coverImageUrl.trim() || null : undefined,
      ...(row.galleryUrls !== undefined ? { galleryUrls: splitList(row.galleryUrls) } : {}),
      imageRights: row.imageRights !== undefined ? row.imageRights.trim() || null : undefined,
      ...(listingTier ? { listingTier } : {}),
      ...(claimStatus ? { claimStatus } : {}),
      featured: row.featured !== undefined ? parseBoolean(row.featured) : undefined,
      sourceUrl: row.sourceUrl !== undefined ? row.sourceUrl.trim() || null : undefined,
      ...(lastVerifiedAt !== undefined ? { lastVerifiedAt } : {}),
    };

    if (existing) {
      await prisma.restaurant.update({ where: { slug: lookupSlug }, data });
      updated.push(name);
    } else {
      await prisma.restaurant.create({
        data: {
          ...data,
          name,
          restaurantId: restaurantId!,
          // lookupSlug respects an explicit `slug` column when the sheet
          // provides one (e.g. to disambiguate two branches sharing a
          // name), falling back to the auto-derived slug otherwise.
          slug: lookupSlug,
        },
      });
      created.push(name);
    }
  }

  return NextResponse.json({ created, updated, warnings });
}
