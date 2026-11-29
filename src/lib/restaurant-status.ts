// Single source of truth for Restaurant lifecycle status — mirrors the
// pattern in supplier-status.ts, but a restaurant tracks three independent
// dimensions (is it open, have we verified it, is it ready to show) instead
// of one combined status.

export const RESTAURANT_BUSINESS_STATUSES = [
  "unknown",
  "active",
  "temporarily_closed",
  "permanently_closed",
] as const;
export type RestaurantBusinessStatus = (typeof RESTAURANT_BUSINESS_STATUSES)[number];

export const RESTAURANT_VERIFICATION_STATUSES = ["pending", "verified", "needs_review"] as const;
export type RestaurantVerificationStatus = (typeof RESTAURANT_VERIFICATION_STATUSES)[number];

export const RESTAURANT_PUBLICATION_STATUSES = ["draft", "published", "archived"] as const;
export type RestaurantPublicationStatus = (typeof RESTAURANT_PUBLICATION_STATUSES)[number];

// Only "published" rows ever appear on the leads directory, regardless of a
// visitor's access token — draft/archived rows stay invisible everywhere.
export const PUBLISHED_RESTAURANT_WHERE = { publicationStatus: "published" as const };

const BUSINESS_STATUS_ALIASES: Record<string, RestaurantBusinessStatus> = {
  unknown: "unknown",
  active: "active",
  temporarily_closed: "temporarily_closed",
  "temporarily closed": "temporarily_closed",
  closed_temporarily: "temporarily_closed",
  permanently_closed: "permanently_closed",
  "permanently closed": "permanently_closed",
  closed: "permanently_closed",
};

const VERIFICATION_STATUS_ALIASES: Record<string, RestaurantVerificationStatus> = {
  pending: "pending",
  verified: "verified",
  needs_review: "needs_review",
  "needs review": "needs_review",
  review: "needs_review",
};

const PUBLICATION_STATUS_ALIASES: Record<string, RestaurantPublicationStatus> = {
  draft: "draft",
  published: "published",
  publish: "published",
  archived: "archived",
  archive: "archived",
};

function normalize<T extends string>(input: string | undefined, aliases: Record<string, T>): T | undefined {
  if (!input) return undefined;
  return aliases[input.trim().toLowerCase()];
}

export function normalizeBusinessStatus(input?: string) {
  return normalize(input, BUSINESS_STATUS_ALIASES);
}
export function normalizeVerificationStatus(input?: string) {
  return normalize(input, VERIFICATION_STATUS_ALIASES);
}
export function normalizePublicationStatus(input?: string) {
  return normalize(input, PUBLICATION_STATUS_ALIASES);
}

const LISTING_TIER_ALIASES: Record<string, string> = { basic: "basic", enhanced: "enhanced", premium: "premium" };
const CLAIM_STATUS_ALIASES: Record<string, string> = {
  unclaimed: "unclaimed",
  pending: "pending",
  claimed: "claimed",
};

export function normalizeListingTier(input?: string) {
  return normalize(input, LISTING_TIER_ALIASES);
}
export function normalizeClaimStatus(input?: string) {
  return normalize(input, CLAIM_STATUS_ALIASES);
}
