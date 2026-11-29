import { prisma } from "@/lib/prisma";
import { PUBLISHED_RESTAURANT_WHERE } from "@/lib/restaurant-status";

export async function getSupplierByLeadsToken(token: string) {
  return prisma.supplier.findFirst({
    where: { leadsAccessToken: token, featured: true },
  });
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

export async function getRestaurantFilterOptions() {
  const restaurants = await prisma.restaurant.findMany({
    where: PUBLISHED_RESTAURANT_WHERE,
    select: { city: true, cuisine: true },
  });
  const cities = Array.from(new Set(restaurants.map((r) => r.city).filter((c): c is string => Boolean(c)))).sort();
  const cuisines = Array.from(new Set(restaurants.flatMap((r) => r.cuisine))).sort();
  return { cities, cuisines };
}
