import { prisma } from "@/lib/prisma";
import { PUBLISHED_RESTAURANT_WHERE } from "@/lib/restaurant-status";

export async function getSupplierByLeadsToken(token: string) {
  return prisma.supplier.findFirst({
    where: { leadsAccessToken: token, featured: true },
  });
}

// Shared by every /leads page: resolves a ?token= to either the site
// owner (via ADMIN_SYNC_TOKEN — see docs/supplier-sync.md) or a Featured
// supplier, or null if neither matches. Centralized so the owner-bypass
// check isn't duplicated per page.
export async function resolveLeadsAccess(token?: string): Promise<{ name: string } | null> {
  if (!token) return null;
  if (token === process.env.ADMIN_SYNC_TOKEN) return { name: "Site owner (preview)" };
  return getSupplierByLeadsToken(token);
}

export async function getPublishedRestaurants(filters: { city?: string; cuisine?: string }) {
  return prisma.restaurant.findMany({
    where: {
      ...PUBLISHED_RESTAURANT_WHERE,
      ...(filters.city ? { city: filters.city } : {}),
      ...(filters.cuisine ? { cuisine: { has: filters.cuisine } } : {}),
    },
    orderBy: [{ city: "asc" }, { name: "asc" }],
  });
}

// Deliberately not filtered by status beyond "published" — see
// PUBLISHED_RESTAURANT_WHERE. A draft/archived restaurant's detail page
// simply doesn't exist (notFound()), same as an unknown slug.
export async function getPublishedRestaurantBySlug(slug: string) {
  return prisma.restaurant.findFirst({
    where: { slug, ...PUBLISHED_RESTAURANT_WHERE },
  });
}

export async function getRestaurantFilterOptions() {
  const restaurants = await prisma.restaurant.findMany({
    where: PUBLISHED_RESTAURANT_WHERE,
    select: { city: true, cuisine: true },
  });
  const cities = Array.from(new Set(restaurants.map((r) => r.city).filter((c): c is string => Boolean(c)))).sort();
  const cuisines = Array.from(new Set(restaurants.flatMap((r) => r.cuisine))).sort();
  return { cities, cuisines };
}
