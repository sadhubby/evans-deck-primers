import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  // Card images are local files in public/cards (npm run sync-cards), so no remote image hosts are needed.
  async redirects() {
    // There's no separate /decks page: the deck index is the home page.
    return [{ source: "/decks", destination: "/", permanent: false }];
  },
};

export default nextConfig;
