import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";

export default function AccountGroupLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <StorefrontHeader />
      <main className="flex-1 bg-gray-100/60">{children}</main>
      <StorefrontFooter />
    </div>
  );
}
