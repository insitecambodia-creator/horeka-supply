import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedRestaurantBySlug, resolveLeadsAccess } from "@/lib/restaurants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
};

function RestrictedNotice() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <span className="inline-block rounded-full border border-stamp px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-stamp">
        Access restricted
      </span>
      <h1 className="mt-5 font-serif text-3xl font-medium text-ink">Featured suppliers only</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
        This page is part of the restaurant leads directory &mdash; a perk for Featured suppliers, and only opens
        with a personal access link.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-mono text-[10.5px] uppercase tracking-wide text-ink-soft">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-ink">{children}</dd>
    </div>
  );
}

function ChipList({ items }: { items: string[] }) {
  if (items.length === 0) return <span className="text-ink-soft">&mdash;</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item} className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-soft">
          {item}
        </span>
      ))}
    </div>
  );
}

export default async function RestaurantLeadPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { token } = await searchParams;

  const supplier = await resolveLeadsAccess(token);
  if (!supplier) return <RestrictedNotice />;

  const restaurant = await getPublishedRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const backHref = `/?token=${encodeURIComponent(token!)}`;
  const mapsUrl =
    restaurant.googleMapsUrl ||
    (restaurant.latitude && restaurant.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${restaurant.latitude},${restaurant.longitude}`
      : null);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <Link href={backHref} className="font-mono text-xs text-ink-soft hover:text-stamp">
        &larr; All restaurant leads
      </Link>

      <div className="mt-4 flex items-start justify-between gap-4">
        <h1 className="font-serif text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
          {restaurant.name}
        </h1>
        {restaurant.businessStatus !== "active" && restaurant.businessStatus !== "unknown" && (
          <span className="mt-1 inline-block shrink-0 rounded-full border border-stamp px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-stamp">
            {restaurant.businessStatus.replace(/_/g, " ")}
          </span>
        )}
      </div>

      {restaurant.description && (
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-soft">{restaurant.description}</p>
      )}

      <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-5 border-t border-line pt-8 sm:grid-cols-2">
        <Field label="Cuisine">
          <ChipList items={restaurant.cuisine} />
        </Field>
        <Field label="Type">
          <ChipList items={restaurant.restaurantType} />
        </Field>

        <Field label="Location">
          {[restaurant.address, restaurant.neighborhood, restaurant.city, restaurant.province]
            .filter(Boolean)
            .join(", ") || "—"}
          {mapsUrl && (
            <a href={mapsUrl} className="mt-1 block text-xs text-stamp hover:underline">
              View on map
            </a>
          )}
        </Field>
        <Field label="Size / price">
          {[
            restaurant.seatingCapacity ? `${restaurant.seatingCapacity} seats` : null,
            restaurant.priceRange,
            restaurant.averageSpendUsd ? `~$${restaurant.averageSpendUsd}/person` : null,
          ]
            .filter(Boolean)
            .join(" · ") || "—"}
        </Field>

        <Field label="Contact">
          <div className="space-y-0.5">
            {restaurant.contactName && <span className="block font-medium">{restaurant.contactName}</span>}
            {restaurant.phone && <span className="block">{restaurant.phone}</span>}
            {restaurant.email && <span className="block">{restaurant.email}</span>}
            {restaurant.telegram && <span className="block">Telegram: {restaurant.telegram}</span>}
            {restaurant.whatsapp && <span className="block">WhatsApp: {restaurant.whatsapp}</span>}
            {!restaurant.contactName &&
              !restaurant.phone &&
              !restaurant.email &&
              !restaurant.telegram &&
              !restaurant.whatsapp && <span className="text-ink-soft">&mdash;</span>}
          </div>
        </Field>
        <Field label="Links">
          <div className="space-y-0.5">
            {restaurant.website && (
              <a href={restaurant.website} className="block text-stamp hover:underline">
                Website
              </a>
            )}
            {restaurant.facebook && (
              <a href={restaurant.facebook} className="block text-stamp hover:underline">
                Facebook
              </a>
            )}
            {restaurant.instagram && (
              <a href={restaurant.instagram} className="block text-stamp hover:underline">
                Instagram
              </a>
            )}
            {restaurant.menuUrl && (
              <a href={restaurant.menuUrl} className="block text-stamp hover:underline">
                Menu
              </a>
            )}
            {restaurant.bookingUrl && (
              <a href={restaurant.bookingUrl} className="block text-stamp hover:underline">
                Reservations
              </a>
            )}
            {restaurant.tripadvisorUrl && (
              <a href={restaurant.tripadvisorUrl} className="block text-stamp hover:underline">
                Tripadvisor
              </a>
            )}
            {!restaurant.website &&
              !restaurant.facebook &&
              !restaurant.instagram &&
              !restaurant.menuUrl &&
              !restaurant.bookingUrl &&
              !restaurant.tripadvisorUrl && <span className="text-ink-soft">&mdash;</span>}
          </div>
        </Field>

        {restaurant.openingHours && <Field label="Opening hours">{restaurant.openingHours}</Field>}

        <Field label="Services">
          <ChipList items={restaurant.services} />
        </Field>
        <Field label="Amenities">
          <ChipList items={restaurant.amenities} />
        </Field>
        <Field label="Dietary options">
          <ChipList items={restaurant.dietaryOptions} />
        </Field>
        <Field label="Payment methods">
          <ChipList items={restaurant.paymentMethods} />
        </Field>
      </div>

      <p className="mt-10 border-t border-line pt-5 font-mono text-xs text-ink-soft">
        Verification: {restaurant.verificationStatus.replace(/_/g, " ")}
        {restaurant.lastVerifiedAt && ` · last verified ${restaurant.lastVerifiedAt.toISOString().slice(0, 10)}`}
      </p>
    </div>
  );
}
