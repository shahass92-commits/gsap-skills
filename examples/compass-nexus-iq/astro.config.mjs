import { defineConfig } from "astro/config";

// Static output. Set SITE_URL when building for a real domain so that the
// canonical and social-card links are absolute.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || "/",
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "never" },
});
