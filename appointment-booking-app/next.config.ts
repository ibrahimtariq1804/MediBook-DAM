import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Faster dev compiles + smaller client bundles for icon libraries
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  // Native modules — don't bundle; faster server cold starts
  serverExternalPackages: ["mssql", "tedious", "bcryptjs"],
};

export default nextConfig;
