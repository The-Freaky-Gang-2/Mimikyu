import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained server for the Docker image; the root is the monorepo so workspace packages get traced.
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
};

export default nextConfig;
