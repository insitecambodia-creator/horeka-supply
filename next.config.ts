import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        // Duplicate supplier record archived 2026-11-04 — merged into the
        // verified "Floral Express flower Shop (Cambodiaflorist)" listing.
        source: "/supplier/floral-express-cambodiaflorist",
        destination: "/supplier/floral-express-flower-shop-cambodiaflorist",
        permanent: true,
      },
      {
        // Legacy URL from before the site's B2B supplier-directory pivot —
        // no page exists at this path anymore, but it still carries SEO
        // traction/backlinks, so it's redirected out to Franck's other
        // site instead of 404ing.
        source: "/restaurants/la-taverne-royale",
        destination: "https://karem-icecream.com/menus/la-taverne-royale",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
