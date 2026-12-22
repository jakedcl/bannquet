import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { mapLegacyRedirects } from "./src/lib/maps/legacy-redirects";
import { COOP_NOHRSC_COOP_IDS, mergedCoopStationId } from "./src/lib/mountain-weather/coop-nohrsc-merge";
import { securityHeaderRules } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  serverExternalPackages: ['unpdf'],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.weather.gov",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  // Basic headers only. A full content policy would need to list every map,
  // tile and photo host, so it's left out; framing is blocked here instead.
  async headers() {
    return securityHeaderRules();
  },
  async redirects() {
    return [
      ...mapLegacyRedirects(),
      ...COOP_NOHRSC_COOP_IDS.map((id) => ({
        source: `/weather/stations/${id}`,
        destination: `/weather/stations/${mergedCoopStationId(id)}`,
        permanent: true,
      })),
      { source: "/studio", destination: "/admin", permanent: false },
      { source: "/studio/:path*", destination: "/admin", permanent: false },
      { source: "/hikers/:username", destination: "/user/:username", permanent: false },
      // Legacy Conditions URLs → unified hub (`/weather` + `tab` / `now`). Destinations must be
      // final hub URLs, not retired routes like `/weather/radar` (those pages redirect again).
      { source: "/conditions", destination: "/", permanent: false },
      { source: "/weather/conditions", destination: "/", permanent: true },
      { source: "/weather/extremes", destination: "/", permanent: true },
      { source: "/weather/maps", destination: "/?tab=radar", permanent: true },
      { source: "/weather/radar", destination: "/?tab=radar", permanent: true },
      { source: "/weather/snow", destination: "/?tab=alerts&category=avalanche", permanent: true },
      { source: "/weather/alerts", destination: "/?tab=alerts", permanent: true },
      { source: "/weather/stations", destination: "/", permanent: true },
      { source: "/weather/webcams", destination: "/?tab=webcams", permanent: true },
      { source: "/stations", destination: "/", permanent: true },
      { source: "/webcams", destination: "/?tab=webcams", permanent: true },
      { source: "/alerts", destination: "/?tab=alerts", permanent: true },
      { source: "/community/posts", destination: "/community?filter=posts", permanent: false },
      { source: "/community/photos", destination: "/community?filter=photos", permanent: false },
      { source: "/community/pins", destination: "/community?filter=pins", permanent: false },
      { source: "/community/routes", destination: "/community?filter=routes", permanent: false },
      { source: "/community/members", destination: "/community?tab=members", permanent: false },
      { source: "/fishing/data-sources", destination: "/sources?tab=fishing", permanent: true },
      { source: "/fishing/sources", destination: "/sources?tab=fishing", permanent: true },
      { source: "/weather/sources", destination: "/sources?tab=weather", permanent: true },
      { source: "/weather/credits", destination: "/sources?tab=weather#weather-station-credits", permanent: true },
      { source: "/trips/new", destination: "/upload?kind=post", permanent: false },
      { source: "/trips/:path*", destination: "/posts", permanent: false },
      { source: "/trips", destination: "/posts", permanent: false },
      { source: "/trip-reports/new", destination: "/upload?kind=post", permanent: false },
      { source: "/trip-reports/:path*", destination: "/posts", permanent: false },
      { source: "/trip-reports", destination: "/posts", permanent: false },
      { source: "/posts/new", destination: "/upload?kind=post", permanent: false },
      { source: "/notifications", destination: "/community", permanent: false },
      { source: "/notifications/:path*", destination: "/community", permanent: false },
      { source: "/peak-finder/sw.js", destination: "/sw-peak-finder.js", permanent: false },
      { source: "/fishing/stocking", destination: "/fishing/freshwater?tab=stocking", permanent: true },
      { source: "/fishing/saltwater/south-beach", destination: "/fishing/saltwater/place/shore-great-kills", permanent: true },
      { source: "/fishing/saltwater/midland-beach", destination: "/fishing/saltwater/place/shore-great-kills", permanent: true },
      { source: "/fishing/saltwater/new-dorp", destination: "/fishing/saltwater/place/shore-great-kills", permanent: true },
      { source: "/fishing/saltwater/cedar-grove", destination: "/fishing/saltwater/place/shore-great-kills", permanent: true },
      { source: "/fishing/saltwater/wolfes-pond", destination: "/fishing/saltwater/place/shore-conference-house", permanent: true },
      { source: "/fishing/saltwater/lemon-creek", destination: "/fishing/saltwater/place/shore-conference-house", permanent: true },
      { source: "/fishing/saltwater/mount-loretto", destination: "/fishing/saltwater/place/shore-conference-house", permanent: true },
      { source: "/fishing/saltwater/alice-austen", destination: "/fishing/saltwater/place/shore-st-george", permanent: true },
      { source: "/fishing/saltwater/faber-park", destination: "/fishing/saltwater/place/shore-fort-wadsworth", permanent: true },
      { source: "/fishing/saltwater/great-kills", destination: "/fishing/saltwater/place/shore-great-kills", permanent: true },
      { source: "/fishing/saltwater/fort-wadsworth", destination: "/fishing/saltwater/place/shore-fort-wadsworth", permanent: true },
      { source: "/fishing/saltwater/conference-house", destination: "/fishing/saltwater/place/shore-conference-house", permanent: true },
      { source: "/fishing/saltwater/st-george", destination: "/fishing/saltwater/place/shore-st-george", permanent: true },
    ];
  },
};

const uploadSourceMaps = Boolean(process.env.SENTRY_AUTH_TOKEN);

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Stay silent (and skip upload) until Jake adds the auth token. A failed
  // upload must not fail the build.
  silent: !uploadSourceMaps,
  telemetry: false,
  sourcemaps: {
    disable: !uploadSourceMaps,
  },
  widenClientFileUpload: uploadSourceMaps,
  errorHandler(err) {
    console.warn(`Sentry source maps upload skipped: ${err.message}`);
  },
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeTracing: true,
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true,
  },
  webpack: {
    // Middleware has no useful error volume and was emitting a Sentry
    // envelope on a large share of requests (Observability Plus events).
    autoInstrumentMiddleware: false,
  },
});
