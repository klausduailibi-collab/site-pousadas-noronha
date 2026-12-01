import posts from "./content/posts.json" with { type: "json" };

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  async redirects() {
    const r = [
      { source: "/en/blog/", destination: "/blog/", permanent: true },
      { source: "/es/blog/", destination: "/blog/", permanent: true },
      { source: "/home/", destination: "/", permanent: true },
    ];
    for (const p of posts) {
      r.push({ source: `/en/${p.slug}/`, destination: `/${p.slug}/`, permanent: true });
      r.push({ source: `/es/${p.slug}/`, destination: `/${p.slug}/`, permanent: true });
    }
    return r;
  },
  async headers() {
    const h = [
      { source: "/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
    if (process.env.ALLOW_INDEXING !== "true") h.push({ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] });
    return h;
  },
};

export default nextConfig;
