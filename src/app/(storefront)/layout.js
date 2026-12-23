import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { WhatsAppFloat } from "@/components/shared/WhatsAppFloat";

export default function StorefrontLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <StorefrontHeader />
      <main className="flex-1">{children}</main>
      <StorefrontFooter />
      <WhatsAppFloat />
    </div>
  );
}
