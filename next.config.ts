import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Otherwise `next dev` writes its own sections into AGENTS.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // The upload form allows 10 MB of files; the rest is room for the form data around them.
    serverActions: { bodySizeLimit: "11mb" },
  },
};

export default nextConfig;
