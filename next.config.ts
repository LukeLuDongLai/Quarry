import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Otherwise `next dev` writes its own sections into AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
