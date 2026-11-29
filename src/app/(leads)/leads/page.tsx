import type { Metadata } from "next";
import { getPublishedRestaurants, getRestaurantFilterOptions, getSupplierByLeadsToken } from "@/lib/restaurants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ token?: string; city?: string; cuisine?: string }>;
};

function RestrictedNotice() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <span className="inline-block rounded-full border border-stamp px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-stamp">
        Access restricted
      </span>
      <h1 className="mt-5 font-serif text-3xl font-medium text-ink">Featured suppliers only</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
        This directory lists restaurants and hotels operating in Cambodia, for suppliers to find potential
        customers. It&apos;s a perk for Featured suppliers, and only opens with a personal access link.
      </p>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
        Already a Featured supplier and don&apos;t have your link? Contact us directly. Not Featured yet?{" "}
        <a href="https://www.restaurant-cambodia.com/about" className="text-stamp hover:underline">
          Find out what Featured means
        </a>
        .
      </p>
    </div>
  );
}

export default async function LeadsPage({ searchParams }: Props) {
  const { token, city, cuisine } = await searchParams;

  // The site owner previews with the same ADMIN_SYNC_TOKEN used for every
  // other admin endpoint, rather than needing a separate credential or a
  // fake Supplier row just to self-grant access.
  const isOwner = Boolean(token) && token === process.env.ADMIN_SYNC_TOKEN;
  const supplier = isOwner ? { name: "Site owner (preview)" } : token ? await getSupplierByLeadsToken(token) : null;
  if (!supplier) return <RestrictedNotice />;

  const [restaurants, filterOptions] = await Promise.all([
    getPublishedRestaurants({ city, cuisine }),
    getRestaurantFilterOptions(),
  ]);

  function filterUrl(next: { city?: string; cuisine?: string }) {
    const params = new URLSearchParams();
    params.set("token", token!);
    const nextCity = next.city !== undefined ? next.city : city;
    const nextCuisine = next.cuisine !== undefined ? next.cuisine : cuisine;
    if (nextCity) params.set("city", nextCity);
    if (nextCuisine) params.set("cuisine", nextCuisine);
    return `/?${params.toString()}`;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      <p className="font-mono text-xs text-ink-soft">Signed in as {supplier.name}</p>
      <h1 className="mt-2 font-serif text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
        Restaurant leads
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
        Hotels, restaurants and caf&eacute;s operating in Cambodia &mdash; cuisine, size and location, so you can
        find businesses worth reaching out to.
      </p>

      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1.5 border-y border-line py-3 font-mono text-xs text-ink-soft">
        <span>
          <b className="font-medium text-ink">{restaurants.length}</b>{" "}
          {restaurants.length === 1 ? "restaurant" : "restaurants"}
        </span>
      </div>

      {(filterOptions.cities.length > 1 || filterOptions.cuisines.length > 1) && (
        <div className="mt-5 flex flex-wrap gap-4 text-xs">
          {filterOptions.cities.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-ink-soft">City:</span>
              <a
                href={filterUrl({ city: undefined })}
                className={`rounded-full border px-3 py-1 ${!city ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-stamp"}`}
              >
                All
              </a>
              {filterOptions.cities.map((c) => (
                <a
                  key={c}
                  href={filterUrl({ city: c })}
                  className={`rounded-full border px-3 py-1 ${city === c ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-stamp"}`}
                >
                  {c}
                </a>
              ))}
            </div>
          )}
          {filterOptions.cuisines.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-ink-soft">Cuisine:</span>
              <a
                href={filterUrl({ cuisine: undefined })}
                className={`rounded-full border px-3 py-1 ${!cuisine ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-stamp"}`}
              >
                All
              </a>
              {filterOptions.cuisines.map((c) => (
                <a
                  key={c}
                  href={filterUrl({ cuisine: c })}
                  className={`rounded-full border px-3 py-1 ${cuisine === c ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-stamp"}`}
                >
                  {c}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr>
              <th className="border-b-[1.5px] border-ink py-2.5 pr-2 text-left font-mono text-[10.5px] font-medium uppercase tracking-wide text-ink-soft">
                Name
              </th>
              <th className="border-b-[1.5px] border-ink py-2.5 px-2 text-left font-mono text-[10.5px] font-medium uppercase tracking-wide text-ink-soft">
                Cuisine / type
              </th>
              <th className="border-b-[1.5px] border-ink py-2.5 px-2 text-left font-mono text-[10.5px] font-medium uppercase tracking-wide text-ink-soft">
                Location
              </th>
              <th className="border-b-[1.5px] border-ink py-2.5 px-2 text-left font-mono text-[10.5px] font-medium uppercase tracking-wide text-ink-soft">
                Size / price
              </th>
              <th className="border-b-[1.5px] border-ink py-2.5 pl-2 text-left font-mono text-[10.5px] font-medium uppercase tracking-wide text-ink-soft">
                Contact
              </th>
            </tr>
          </thead>
          <tbody>
            {restaurants.map((r) => (
              <tr key={r.id}>
                <td className="border-b border-line py-3 pr-2 align-top">
                  <span className="font-medium text-ink">{r.name}</span>
                  {r.businessStatus !== "active" && r.businessStatus !== "unknown" && (
                    <span className="ml-2 inline-block rounded-full border border-stamp px-1.5 py-px font-mono text-[9px] uppercase tracking-wide text-stamp">
                      {r.businessStatus.replace(/_/g, " ")}
                    </span>
                  )}
                  {r.website && (
                    <a href={r.website} className="mt-0.5 block text-xs text-stamp hover:underline">
                      Website
                    </a>
                  )}
                </td>
                <td className="border-b border-line py-3 px-2 align-top text-xs text-ink-soft">
                  {[...r.cuisine, ...r.restaurantType].join(", ") || "—"}
                </td>
                <td className="border-b border-line py-3 px-2 align-top text-xs text-ink-soft">
                  {[r.neighborhood, r.city].filter(Boolean).join(", ") || "—"}
                </td>
                <td className="border-b border-line py-3 px-2 align-top font-mono text-xs text-ink-soft">
                  {[r.seatingCapacity ? `${r.seatingCapacity} seats` : null, r.priceRange].filter(Boolean).join(
                    " · "
                  ) || "—"}
                </td>
                <td className="border-b border-line py-3 pl-2 align-top text-xs text-ink-soft">
                  {r.phone && <span className="block">{r.phone}</span>}
                  {r.email && <span className="block">{r.email}</span>}
                  {!r.phone && !r.email && "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {restaurants.length === 0 && (
          <p className="mt-6 text-center text-sm text-ink-soft">No restaurants match these filters yet.</p>
        )}
      </div>
    </div>
  );
}
