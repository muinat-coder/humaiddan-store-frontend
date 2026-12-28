import { catalogApi } from "@/services/catalog-api";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";

export default async function AccountGroupLayout({ children }) {
  const categories = await catalogApi.getCategories();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-gray-900">
      <StorefrontHeader categories={categories} />
      <main className="flex-1 bg-[#F7F6F3]">{children}</main>
      <StorefrontFooter />
    </div>
  );
}
