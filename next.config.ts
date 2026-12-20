import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  // Don't generate AGENTS.md (notes for AI coding assistants) on `next dev`:
  // agentRules writes the docs pointer, experimental.agentUpgrade the upgrade reminders.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Card images are local files in public/cards (npm run sync-cards), so no remote image hosts are needed.
  async redirects() {
    // There's no separate /decks page: the deck index is the home page.
    return [{ source: "/decks", destination: "/", permanent: false }];
  },
};

export default nextConfig;
