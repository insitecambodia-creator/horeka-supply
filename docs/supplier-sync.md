# Supplier sync (Google Sheet → database)

Supplier data is maintained in a Google Sheet and pushed into the live database
through an API endpoint. The sheet is the source of truth for suppliers —
`prisma/seed.ts`'s hardcoded supplier list is only a local/manual bootstrap and
is never run automatically against production (see `prisma/seed-categories.ts`,
which is what actually runs on every deploy, and only touches categories).

The current sheet: **Restaurant Cambodia Supply — Suppliers**
(`https://docs.google.com/spreadsheets/d/1Dpfr3-5yNyYlNSYKRGr0Sp5Bw5030Cy6kdzpTUjvNYo/edit`),
pre-filled with the 20 suppliers already live on the site.

## Sheet columns

| Column | Required | Notes |
| --- | --- | --- |
| Name | Yes | Used to derive the supplier's URL slug for a brand-new supplier. Renaming an existing one via the sheet creates a new entry rather than renaming the existing one — treat name as a stable identifier. (A legal-name/rebrand update that should keep the existing URL needs the sync API's `slug` field, not just a sheet edit — see below.) |
| Description | No | Shown on the supplier's page and card if present; the section is just omitted otherwise. Fill in when you can, but it's not a blocker for getting a supplier listed. |
| City | Yes (unless removing) | Free text, e.g. "Phnom Penh". |
| Categories | Yes (unless removing) | Comma-separated category names (e.g. `Coffee & tea, Consumables`) or slugs (e.g. `coffee-tea, consumables`). Unknown categories are ignored with a warning, not fatal. |
| Phone | No | |
| WhatsApp | No | |
| Telegram | No | Any of `@username`, `username`, `https://t.me/username` or `t.me/username` — normalized to `@username` on save (case preserved). |
| Email | No | |
| Website | No | |
| Address | No | Free text street address. |
| Verified | No | `TRUE`/`Yes`/`1` to show a blue "Verified" badge — meant for suppliers you've personally confirmed are real (called them, checked they operate in that category). Leave blank otherwise. Don't set this based on how confident a source *sounds* — that's what led to it being removed once already. |
| Verified contact person | No | Free text name (e.g. "Mrs Sambath") of the specific person you spoke to when verifying. Shown as a "we recommend asking for &lt;name&gt;" note on the supplier page — but only when Verified is also set, so it never appears on an unconfirmed listing. Deliberately text-only, no photo: a stock/placeholder photo would undercut the point of it. Fill it in only once you've actually spoken to that person. |
| Featured | No | `TRUE`/`Yes`/`1` to show an amber "Featured" badge, highlight the card, and sort this supplier first within its categories (and in the all-suppliers list). This is the paid-placement flag — keep it separate from Verified so paying never implies trust. |
| Has featured page | No | `TRUE`/`Yes`/`1` to serve a hand-authored, richer landing page at that supplier's existing `/supplier/[slug]` URL instead of the standard layout — same URL either way, nothing to re-link. There's no content-management system behind this: each page is a one-off component hard-coded into `src/components/featured/registry.tsx`, keyed by the supplier's slug. Only set this to `true` after that component has actually been built and registered — setting it on a supplier with no matching registry entry silently falls back to the standard layout, it does not error. |
| Status | No | Leave blank or `Active` for a normal listing. See "Supplier status" below — only the Name column is required when you're just changing status on an existing supplier. |
| Closure reason | No | Free text, e.g. "Closed down, Dec 2025" or "Not responding to calls/messages". Shown nowhere publicly by default — kept for your own reference. |
| Internal notes | No | Free text, private. Never rendered on any public page. |

Not a sheet column, API-only: `slug`. Set it to an existing supplier's current
slug when you need to change its `name` (a legal-name update, a rebrand,
fixing a typo) without changing its live URL or creating a duplicate — the
row is matched by this slug instead of the new name's slugified form, and
the stored slug itself never changes on an update. Omit it for everything
else; a brand-new supplier always gets its slug auto-derived from `name`.

Also API-only: `leadsAccessToken`. See "Restaurant leads directory" below —
set this (e.g. a value from `openssl rand -hex 16`) when a supplier becomes
Featured, to grant it access to `leads.restaurant-cambodia.com`.

## Supplier status

Suppliers are never deleted from the database by this endpoint — closing or
archiving a supplier preserves its full history (so it can be restored, and
so the same business doesn't get accidentally re-added later). `status`
accepts any of these values, plus the older words in parentheses (kept
working for backwards compatibility with habits from before this existed):

| Status | Meaning | Public visibility |
| --- | --- | --- |
| `active` (default) | Normal listing. | Shown everywhere. |
| `needs_review` (`review`) | Flagged as due for a manual check (e.g. not verified in 12+ months). Not auto-applied — set it by hand. | Shown everywhere, same as active. |
| `temporarily_inactive` (`inactive`, `paused`) | Business is temporarily not operating/reachable. | Hidden from directory/category/search/counts. Profile page stays up with a notice banner. |
| `permanently_closed` (`closed`) | Business has shut down for good. | Hidden from directory/category/search/counts. Profile page stays up with a notice banner, contact details and products hidden, and a list of active alternatives in the same category. |
| `archived` (`archive`, `remove`, `removed`, `delete`, `deleted`) | Pulled from public discovery entirely, e.g. a duplicate or a listing you no longer want surfaced. | Profile page 404s (record is preserved in the database, URL is not redirected). |

Changing a supplier's status sets `statusChangedAt` to the current time
automatically (only when the status actually changes). `lastCheckedAt`
updates on every sync touching that row, regardless of status.

To restore an archived or closed supplier, sync it again with
`"status": "active"` (or `"needs_review"`).

Valid category names (must match one of these, case-insensitive):
Fresh produce, Meat & poultry, Seafood, Bakery, Eggs & dairy, Dry goods,
Beverages, Beer & alcohol, Coffee & tea, Desserts, Condiments, Ice, Cleaning
products, Packaging, Consumables, Gas supplier, Internet, Equipment
maintenance, Air conditioning, Cleaning services, Pest control, Laundry,
Security, Flowers & decoration, Live music agency, Payment services, POS
software, Marketing, Insurance, Kitchen equipment, POS hardware, Furniture &
fixtures, Signage & branding, Tableware.

There's no "Utilities" category — electricity and water in Cambodia go
through state-owned monopolies (EDC, PPWC), so there's no supplier choice to
list.

## Removing a category

`prisma/data/categories.ts` is upsert-only on deploy (see
`prisma/seed-categories.ts`) — removing a row from that file stops it being
kept up to date, but doesn't delete the row already in the database. To
actually delete one:

```bash
# Dry run first — reports affected suppliers, deletes nothing:
curl -X DELETE "https://<your-deployment>/api/admin/categories?slug=utilities" \
  -H "Authorization: Bearer $ADMIN_SYNC_TOKEN"

# Then actually delete it:
curl -X DELETE "https://<your-deployment>/api/admin/categories?slug=utilities&confirm=true" \
  -H "Authorization: Bearer $ADMIN_SYNC_TOKEN"
```

Deleting a category untags any suppliers that had it (their own record is
untouched) — the response lists which suppliers were affected, and flags
any left with zero categories as `orphanedSuppliers` so you know to re-tag
them.

Note the distinction between similarly-named categories: "Equipment
maintenance" is for repair/servicing of existing equipment, while "Kitchen
equipment" is for buying new equipment. Likewise "POS software" is the
subscription/software, while "POS hardware" is the physical terminals/printers
— aimed at newcomers setting up a new place rather than day-to-day supply.

## The sync endpoint

```
POST https://<your-deployment>/api/admin/suppliers/sync
Authorization: Bearer <ADMIN_SYNC_TOKEN>
Content-Type: application/json

{
  "suppliers": [
    {
      "name": "Example Co., Ltd.",
      "description": "What they supply.",
      "city": "Phnom Penh",
      "categories": "Fresh produce, Dry goods",
      "phone": "+855 12 345 678",
      "telegram": "@example_co",
      "email": "sales@example.com",
      "website": "https://example.com",
      "verified": false,
      "featured": false,
      "status": "Active"
    }
  ]
}
```

`ADMIN_SYNC_TOKEN` must be set as an environment variable (same value locally
in `.env` and in Vercel's project Environment Variables — treat it as a
secret, don't commit it or paste it anywhere public).

Response:

```json
{
  "created": ["Example Co., Ltd."],
  "updated": [],
  "warnings": []
}
```

Each row is processed independently — one bad row (missing name, unknown
category, etc.) is skipped with a warning rather than failing the whole batch.
Matching an existing supplier is by slugified name, so upserts are safe to
call repeatedly (idempotent) with the sheet's full current content each time.

Only fields present in a row are changed — omit a field entirely to leave
the existing value alone. This means a pure status change (archiving,
marking inactive, restoring) only needs `name` and `status`; it won't wipe
out the supplier's city, categories, contact details, etc. (`categories`
is the one exception: if you include it but every value fails to match a
known category, the existing categories are left untouched and a warning
is returned, rather than clearing them to none).

## Listing and filtering suppliers (admin)

```
GET https://<your-deployment>/api/admin/suppliers?status=needs_review&staleDays=365
Authorization: Bearer <ADMIN_SYNC_TOKEN>
```

Both query params are optional. `status` filters to one status (any value
from the table above); omit it to list every supplier regardless of status.
`staleDays` (default 365) controls the `stale` flag returned on each active
supplier whose `lastCheckedAt` is older than that many days — a candidate to
manually set to `needs_review`, never changed automatically.

## Wiring n8n

1. **Trigger**: a Google Sheets trigger node (on row change) or a schedule
   (e.g. every 15–30 minutes) reading all rows from the sheet.
2. **Transform**: map each sheet row to the JSON shape above (an n8n "Set" or
   "Code" node), collecting all rows into a single `suppliers` array.
3. **HTTP Request node**: `POST` to `/api/admin/suppliers/sync` with header
   `Authorization: Bearer <ADMIN_SYNC_TOKEN>` and the JSON body from step 2.
4. Optionally add a step that surfaces the response's `warnings` array
   somewhere visible (Slack message, email, or writing back into a "Sync
   status" column in the sheet) so bad rows don't go unnoticed silently.

## Manual test

Create a test supplier:

```bash
curl -X POST https://<your-deployment>/api/admin/suppliers/sync \
  -H "Authorization: Bearer $ADMIN_SYNC_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"suppliers":[{"name":"Test Supplier","description":"Testing the sync endpoint.","city":"Phnom Penh","categories":"Ice"}]}'
```

Check the response's `created` array, then look it up at `/supplier/test-supplier`
on the site. Archive it afterwards (its database row is kept, not deleted —
this endpoint never hard-deletes a supplier):

```bash
curl -X POST https://<your-deployment>/api/admin/suppliers/sync \
  -H "Authorization: Bearer $ADMIN_SYNC_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"suppliers":[{"name":"Test Supplier","status":"archived"}]}'
```

# Product sync (per-supplier product lists)

Each supplier can optionally list their own products with prices. These are
shown **only on that supplier's own page** — never as a table comparing
suppliers against each other, since the same product name from different
suppliers isn't a fair comparison (origin, grade, and quality differ). There's
no shared product catalog; every product belongs to exactly one supplier.

The current sheet: **Restaurant Cambodia Supply — Products**
(`https://docs.google.com/spreadsheets/d/1sZ1V_9Da20OiPlE5um9E9IW-SaM-kgbhIVd-6DT_kP0/edit`).

## Sheet columns

| Column | Required | Notes |
| --- | --- | --- |
| Supplier Name | Yes | Must match an existing supplier's name (from the Suppliers sheet) exactly, case-insensitive. Unknown supplier names are skipped with a warning. |
| Product | Yes | Free text, e.g. "Rib-eye steak". Combined with Supplier Name, this is the key used to match existing rows on re-sync. |
| Unit | No | Free text, e.g. "per kg", "per case of 24". |
| Price | No | Numeric; currency symbols are stripped automatically if present. |
| Currency | No | Defaults to `USD`. |
| Notes | No | Free text, e.g. grade/origin/minimum order quantity. |
| Status | No | Set to `Remove` (or `Inactive`/`Delete`) to delete that product on next sync — only Supplier Name and Product are required in that case. |

## The sync endpoint

```
POST https://<your-deployment>/api/admin/products/sync
Authorization: Bearer <ADMIN_SYNC_TOKEN>
Content-Type: application/json

{
  "products": [
    {
      "supplierName": "Boncafé (Cambodia) Ltd.",
      "name": "Espresso beans (1kg)",
      "unit": "per kg",
      "price": 9.5,
      "currency": "USD",
      "notes": "Arabica blend",
      "status": "Active"
    }
  ]
}
```

Same auth (`ADMIN_SYNC_TOKEN`) and per-row error handling as the supplier
sync endpoint above.

# Testimonial sync (restaurant referrals, per supplier)

A short referral from a restaurant/hotel/café that already uses a given
supplier — shown on that supplier's own page. Deliberately not a star-rated
review (no rating field): this is closer to "ask for us by name" than a
review platform. Added manually by the directory owner only, never by the
public — there's no submission form for these.

`restaurantName`/`restaurantUrl` are plain text/a plain link for now, not a
foreign key into a real restaurants table. Building an actual restaurants
database is a later phase; this is the simple version to start with.

## The sync endpoint

```
POST https://<your-deployment>/api/admin/testimonials/sync
Authorization: Bearer <ADMIN_SYNC_TOKEN>
Content-Type: application/json

{
  "testimonials": [
    {
      "supplierName": "PHS Asia Co., Ltd.",
      "quote": "We have been ordering our cleaning products from PHS since 2015, we are so happy with their service and their low prices.",
      "reviewerName": "Andrew",
      "restaurantName": "La Taverne Royale",
      "restaurantUrl": "https://www.facebook.com/LaTaverneRoyale",
      "status": "Active"
    }
  ]
}
```

`supplierName` matches an existing supplier by slug or name, same lookup as
product sync — an unknown supplier is skipped with a warning, never
created. `quote` and `restaurantName` are required; `reviewerName` and
`restaurantUrl` are optional. Matching on re-sync is by
(`supplierName`, `restaurantName`) — the same restaurant can only have one
testimonial per supplier, and re-syncing it updates the existing one rather
than creating a duplicate.

Set `status` to `Remove` (or `Inactive`/`Delete`) to delete a testimonial on
next sync — only `supplierName` and `restaurantName` are required in that
case.

Same auth (`ADMIN_SYNC_TOKEN`) and per-row error handling as the supplier
sync endpoint above.

# Restaurant leads directory (leads.restaurant-cambodia.com)

A gated, B2B directory of restaurants/hotels/cafés operating in Cambodia —
built for **suppliers** to find potential customers, not for diners choosing
where to eat. It lives on its own subdomain, separate from the main
supplier-facing site, and only opens with a per-supplier access link. This
is the "actual restaurants database" the testimonial sync section above
mentions as a later phase.

The current sheet: **Restaurant Cambodia — Master Restaurant Database**
(`https://docs.google.com/spreadsheets/d/1wSzsrAHyVmsQ8-7xafbaKDwv83Zyp9poo7V-bikayvc/edit`),
with its own "Field guide" and "Taxonomies" tabs documenting each column and
its accepted values.

**The sheet's "Private contacts" tab is never synced or exposed anywhere —
it's your own internal verification notes, not directory data.** Only the
"Restaurants" tab is synced, and only its `public` fields (phone/email are
explicitly meant to be public business contacts per that tab's field guide,
already distinct from the private-contacts tab).

## Access: who can see it

Only Featured suppliers — gated by `Supplier.leadsAccessToken` (see
"Not a sheet column, API-only" above), checked together with `featured` at
read time. There's no login screen: a supplier's whole credential is a link
like `https://leads.restaurant-cambodia.com/?token=<their token>`, which you
hand them directly when they become Featured. Because the check re-reads
`featured` on every request (not just at the time you set the token),
un-featuring a supplier revokes their access immediately — no separate
token rotation step needed. To grant access, generate a token yourself
(`openssl rand -hex 16`) and set it via the normal supplier sync endpoint:

```
curl -X POST https://<your-deployment>/api/admin/suppliers/sync \
  -H "Authorization: Bearer $ADMIN_SYNC_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"suppliers":[{"slug":"some-supplier","name":"Some Supplier","featured":true,"leadsAccessToken":"<generated token>"}]}'
```

## Only published restaurants are ever shown

`publication_status` must be `Published` for a restaurant to appear on the
leads directory — `Draft` and `Archived` rows stay invisible even with a
valid access token, same idea as a supplier's public-visibility rules.

## The sync endpoint

```
POST https://<your-deployment>/api/admin/restaurants/sync
Authorization: Bearer <ADMIN_SYNC_TOKEN>
Content-Type: application/json

{
  "restaurants": [
    {
      "restaurantId": "REST-0001",
      "name": "306 Wagyu Steakhouse",
      "businessStatus": "Active",
      "verificationStatus": "Verified",
      "publicationStatus": "Published",
      "cuisine": "Western|Steakhouse",
      "restaurantType": "Fine dining",
      "city": "Phnom Penh",
      "neighborhood": "BKK1",
      "phone": "+855 12 345 678",
      "email": "info@306wagyu.example",
      "priceRange": "$$$",
      "seatingCapacity": 60
    }
  ]
}
```

Field names are the sheet's own column names in camelCase. Fields that take
multiple values in the sheet (`cuisine`, `restaurant_type`, `services`,
`amenities`, `dietary_options`, `payment_methods`, `gallery_urls`) accept a
`|`-separated string, matching the sheet's own convention, or a JSON array.
`restaurantId` is required for a brand-new restaurant (it's the sheet's own
stable "REST-0001" style ID) but can be omitted on an update. As with
supplier sync, pass `slug` to match an existing restaurant by its stable
slug instead of the new name's slugified form — useful for a rename that
shouldn't change the live URL, and it's also the URL each restaurant's own
detail page lives at: `leads.restaurant-cambodia.com/restaurants/<slug>`.
Any field explicitly included (even blank) overwrites the existing value;
an omitted field is left alone.

One more column worth adding to the Restaurants tab: **`contact_name`**
(maps to `contactName`). This is deliberately separate from the sheet's
"Private contacts" tab — that tab is internal-only and its own field guide
flags its entries as unverified ("Verify email before public use"), so it's
never synced here. `contact_name` on the Restaurants tab is a name *you*
choose to put in front of suppliers on the gated leads directory (e.g. a
manager or owner you're comfortable naming) — leave it blank until you are.

Same auth (`ADMIN_SYNC_TOKEN`) and per-row error handling as the supplier
sync endpoint. `listing_tier` and `claim_status` are stored as-sent but
nothing in the app reads them yet — they're carried over from the sheet for
a later phase (restaurant self-claim, paid tiers), not acted on today.

## One-time setup: the subdomain itself

`leads.restaurant-cambodia.com` needs to be attached as a domain in Vercel
pointing at this same project (same as how `supplier.restaurant-cambodia.com`
is set up) — a CNAME record, not a new deployment. Ask your host/registrar
contact to add it if it isn't already there; the app-side routing
(`src/proxy.ts`) is already in place and just needs the DNS/Vercel domain to
exist.
