import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mysql2", "@aws-sdk/client-ssm"],
};

export default nextConfig;
