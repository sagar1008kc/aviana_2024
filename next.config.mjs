/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully static, local-first app: no server, no accounts, no tracking.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};
export default nextConfig;
