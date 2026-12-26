import { ComingSoonPage } from "@/components/storefront/ComingSoonPage";

// TODO(launch-switch): Once testing finishes, replace ComingSoonPage with the real storefront
// from (storefront)/home/page.js and configure a 308 redirect from /home -> / (update
// sitemap.js, site.webmanifest start_url, and home/page.js canonical).
export default function RootPage() {
  return <ComingSoonPage />;
}
