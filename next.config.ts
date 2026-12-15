import type { NextConfig } from "next";
const config: NextConfig = { poweredByHeader: false, async redirects() { return [{source:"/docs",destination:"/docs/getting-started",permanent:false},{source:"/renew",destination:"/docs/updates",permanent:false}]; } };
export default config;
