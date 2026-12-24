import { notFound } from "next/navigation";
import { catalogService } from "@/services";
import { ProductDetailView } from "@/features/products/ProductDetailView";

export function generateStaticParams() {
  return catalogService.getProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = catalogService.getProductBySlug(slug);
  if (!product) return { title: "Product Not Found | Humaiddan Stores" };

  return {
    title: `${product.name} | Humaiddan Stores`,
    description:
      product.description?.slice(0, 155) ||
      `Wholesale ${product.name} bundle from Humaiddan Stores Lagos.`,
    openGraph: {
      title: `${product.name} | Humaiddan Stores`,
      description: product.description?.slice(0, 155),
      images: product.images?.[0] ? [product.images[0]] : undefined,
    },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = catalogService.getProductBySlug(slug);
  if (!product) notFound();

  const related = catalogService
    .getProducts()
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
    .slice(0, 4);
  const productReviews = catalogService.getReviewsForProduct(product.id);

  return (
    <ProductDetailView
      product={product}
      related={related}
      productReviews={productReviews}
    />
  );
}
