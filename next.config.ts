import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mysql2", "@aws-sdk/client-ssm", "@aws-sdk/client-lambda"],
};

export default nextConfig;
