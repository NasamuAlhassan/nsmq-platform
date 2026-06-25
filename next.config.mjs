/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep heavy, server-only libraries out of the webpack bundle. Next would
  // otherwise try to bundle pdf.js / docx / react-pdf, which breaks on Vercel's
  // serverless runtime (and slows builds). These run only in Node API routes.
  experimental: {
    serverComponentsExternalPackages: ["unpdf", "mammoth", "@react-pdf/renderer"],
  },
};

export default nextConfig;
