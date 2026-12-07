import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // smaller production image (used by ./Dockerfile)
};
export default nextConfig;
