import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@marketwaka/ui", "@marketwaka/shared"],
};

const sentryOptions: Parameters<typeof withSentryConfig>[1] = {
  ...(process.env.SENTRY_ORG ? { org: process.env.SENTRY_ORG } : {}),
  ...(process.env.SENTRY_PROJECT ? { project: process.env.SENTRY_PROJECT } : {}),
  ...(process.env.SENTRY_AUTH_TOKEN ? { authToken: process.env.SENTRY_AUTH_TOKEN } : {}),
  // Upload source maps only when an auth token is present (e.g. in CI);
  // stay silent on local builds without one.
  silent: !process.env.SENTRY_AUTH_TOKEN,
};

export default withSentryConfig(withNextIntl(nextConfig), sentryOptions);
